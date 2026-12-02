// ---------------------------------------------------------------------------
// fetchFeeds.js — resilient client-side CORS-proxy fetch engine
// ---------------------------------------------------------------------------
// GitHub Pages cannot run a backend, so every feed is pulled straight from the
// browser through public CORS proxies, with an automatic fallback chain:
//
//   1. allorigins (raw XML)      -> parsed natively with DOMParser
//   2. rss2json  (pre-parsed JSON) -> mapped into the same item shape
//
// Feeds are fetched in small concurrent batches (Promise.allSettled) so public
// proxies aren't rate-limited and one dead feed never blocks the rest.
// ---------------------------------------------------------------------------

import { parseFeedXml, applyKeywordFilter } from './rssParser';

const REQUEST_TIMEOUT_MS = 15000;

/** Build the two proxy endpoints for a given feed URL. */
export const buildProxyUrls = (feedUrl) => ({
  allorigins: `https://api.allorigins.win/raw?url=${encodeURIComponent(feedUrl)}`,
  rss2json: `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}`,
});

/** fetch() with an AbortController timeout. */
async function fetchWithTimeout(url, options = {}, timeout = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Normalise a date string into epoch ms. rss2json emits "YYYY-MM-DD HH:mm:ss"
 * (UTC) which Safari/older engines can't Date.parse directly.
 */
function normalizeDate(value) {
  if (!value) return 0;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {
    return Date.parse(value.replace(' ', 'T') + 'Z') || 0;
  }
  return Date.parse(value) || 0;
}

/** Strip HTML tags from a string (used for rss2json descriptions). */
function stripHtml(html) {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body ? doc.body.textContent : '').replace(/\s+/g, ' ').trim();
  } catch {
    return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

/** Map a single rss2json item into the app's normalised item shape. */
function mapRss2JsonItem(raw, feed) {
  const published = normalizeDate(raw.pubDate);
  const audioUrl = raw.enclosure && raw.enclosure.link ? raw.enclosure.link : '';
  const audioType = raw.enclosure && raw.enclosure.type ? raw.enclosure.type : '';
  return {
    id: `${feed.id}::${raw.guid || raw.link || raw.title}`,
    feedId: feed.id,
    feedName: feed.name,
    category: feed.category,
    type: feed.type,
    title: stripHtml(raw.title) || '(untitled)',
    link: raw.link || '',
    author: raw.author || '',
    published,
    publishedISO: published ? new Date(published).toISOString() : '',
    summary: stripHtml(raw.description || raw.content || '').slice(0, 500),
    content: raw.content || raw.description || '',
    image: raw.thumbnail || '',
    audioUrl,
    audioType,
    duration: 0,
    durationLabel: '',
    youtubeId: '',
    isPodcast: feed.type === 'podcast' || !!audioUrl,
    isVideo: feed.type === 'youtube',
  };
}

/** Approach 1: allorigins raw XML -> native DOMParser. */
async function loadViaAllOrigins(feed) {
  const { allorigins } = buildProxyUrls(feed.url);
  const res = await fetchWithTimeout(allorigins, { headers: { Accept: 'application/xml,text/xml,*/*' } });
  if (!res.ok) throw new Error(`allorigins HTTP ${res.status}`);
  const text = await res.text();
  if (!text || !text.includes('<')) throw new Error('allorigins returned non-XML payload');
  const items = parseFeedXml(text, feed);
  return { items: applyKeywordFilter(items, feed), source: 'allorigins' };
}

/** Approach 2: rss2json pre-parsed JSON. */
async function loadViaRss2Json(feed) {
  const { rss2json } = buildProxyUrls(feed.url);
  const res = await fetchWithTimeout(rss2json);
  if (!res.ok) throw new Error(`rss2json HTTP ${res.status}`);
  const data = await res.json();
  if (!data || data.status !== 'ok' || !Array.isArray(data.items)) {
    throw new Error(data && data.message ? data.message : 'rss2json returned no items');
  }
  const items = data.items.map((raw) => mapRss2JsonItem(raw, feed));
  return { items: applyKeywordFilter(items, feed), source: 'rss2json' };
}

/**
 * Load a single feed through the proxy fallback chain.
 * @returns {Promise<{items: Array, source: string}>}
 */
export async function loadFeed(feed) {
  const errors = [];
  try {
    return await loadViaAllOrigins(feed);
  } catch (err) {
    errors.push(`allorigins: ${err.message}`);
  }
  try {
    return await loadViaRss2Json(feed);
  } catch (err) {
    errors.push(`rss2json: ${err.message}`);
  }
  throw new Error(errors.join(' | '));
}

/**
 * Fetch every enabled feed in small concurrent batches.
 *
 * @param {Array<object>} feeds           feed config entries to fetch
 * @param {object}   [opts]
 * @param {number}   [opts.batchSize=4]   feeds per concurrent batch
 * @param {(result:object)=>void} [opts.onFeedDone]  called per feed as it lands
 * @param {(result:object)=>void} [opts.onBatchDone] called after each batch
 * @returns {Promise<Array<object>>} per-feed results
 *          { feedId, feed, status:'ok'|'empty'|'error', items, source, error }
 */
export async function fetchAllFeeds(feeds, opts = {}) {
  const { batchSize = 4, onFeedDone, onBatchDone } = opts;
  const results = [];

  for (let i = 0; i < feeds.length; i += batchSize) {
    const batch = feeds.slice(i, i + batchSize);

    // Mark the batch as loading first so the UI can show per-source spinners.
    batch.forEach((feed) => onFeedDone && onFeedDone({ feedId: feed.id, feed, status: 'loading' }));

    const settled = await Promise.allSettled(batch.map((feed) => loadFeed(feed)));

    settled.forEach((outcome, idx) => {
      const feed = batch[idx];
      let result;
      if (outcome.status === 'fulfilled') {
        const { items, source } = outcome.value;
        result = {
          feedId: feed.id,
          feed,
          status: items.length ? 'ok' : 'empty',
          items,
          source,
          fetchedAt: Date.now(),
        };
      } else {
        result = {
          feedId: feed.id,
          feed,
          status: 'error',
          items: [],
          error: outcome.reason ? outcome.reason.message : 'unknown error',
          fetchedAt: Date.now(),
        };
      }
      results.push(result);
      if (onFeedDone) onFeedDone(result);
    });

    if (onBatchDone) onBatchDone(results);
  }

  return results;
}
