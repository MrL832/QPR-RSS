// ---------------------------------------------------------------------------
// fetchFeeds.js — resilient client-side CORS-proxy fetch engine
// ---------------------------------------------------------------------------
// GitHub Pages cannot run a backend, so every feed is pulled straight from the
// browser through public CORS proxies. The public proxy landscape is flaky, so
// instead of trying proxies one-by-one (which makes a dead proxy cost the full
// timeout on *every* feed) we:
//
//   1. fire every proxy in PARALLEL and take the first valid response
//   2. prefer full-fidelity XML (allorigins / codetabs) over rss2json's
//      truncated free-tier payload, via a short "grace" window
//   3. trip a per-proxy circuit breaker after repeated failures so a dead
//      proxy stops being retried for every feed
//
// Feeds are still fetched in small concurrent batches (Promise.allSettled) so
// remaining proxies aren't rate-limited and one dead feed never blocks the UI.
// ---------------------------------------------------------------------------

import { parseFeedXml, applyKeywordFilter } from './rssParser';

const REQUEST_TIMEOUT_MS = 12000;
/** How long we wait for a full-XML proxy to beat a fast rss2json reply. */
const GRACE_MS = 2000;

/** Build the proxy endpoints for a given feed URL. */
export const buildProxyUrls = (feedUrl) => ({
  allorigins: `https://api.allorigins.win/raw?url=${encodeURIComponent(feedUrl)}`,
  codetabs: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(feedUrl)}`,
  rss2json: `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}`,
});

// --- Per-proxy circuit breaker ---------------------------------------------
// After FAIL_THRESHOLD consecutive failures a proxy is skipped for COOLDOWN_MS
// so a dead proxy doesn't keep costing time on every feed.
const FAIL_THRESHOLD = 3;
const COOLDOWN_MS = 5 * 60 * 1000;
const breaker = {
  allorigins: { fails: 0, until: 0 },
  codetabs: { fails: 0, until: 0 },
  rss2json: { fails: 0, until: 0 },
};

function isOpen(name) {
  return breaker[name] ? breaker[name].until > Date.now() : false;
}
function record(name, ok) {
  const b = breaker[name];
  if (!b) return;
  if (ok) {
    b.fails = 0;
    b.until = 0;
  } else {
    b.fails += 1;
    if (b.fails >= FAIL_THRESHOLD) {
      b.until = Date.now() + COOLDOWN_MS;
      b.fails = 0;
    }
  }
}

// --- Helpers ----------------------------------------------------------------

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

/** Reject a promise after `ms` (used to bound the XML "grace" wait). */
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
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

// --- Individual proxy loaders ----------------------------------------------

/** Raw XML through a CORS proxy -> native DOMParser (full feed). */
async function loadXml(proxyUrl, feed, source) {
  const res = await fetchWithTimeout(proxyUrl, {
    headers: { Accept: 'application/xml,text/xml,*/*' },
  });
  if (!res.ok) throw new Error(`${source} HTTP ${res.status}`);
  const text = await res.text();
  const head = text.slice(0, 400).toLowerCase();
  if (!text || !text.includes('<')) throw new Error(`${source} returned non-XML`);
  // Some proxies answer 200 with a Cloudflare/HTML error page.
  if (head.includes('<!doctype html') || head.includes('<html')) {
    throw new Error(`${source} returned an HTML page`);
  }
  const items = parseFeedXml(text, feed);
  return { items: applyKeywordFilter(items, feed), source };
}

/** rss2json pre-parsed JSON (fast, but free tier caps at 10 items). */
async function loadViaRss2Json(feed) {
  const res = await fetchWithTimeout(buildProxyUrls(feed.url).rss2json);
  if (!res.ok) throw new Error(`rss2json HTTP ${res.status}`);
  const data = await res.json();
  if (!data || data.status !== 'ok' || !Array.isArray(data.items)) {
    throw new Error(data && data.message ? data.message : 'rss2json returned no items');
  }
  const items = data.items.map((raw) => mapRss2JsonItem(raw, feed));
  return { items: applyKeywordFilter(items, feed), source: 'rss2json' };
}

/**
 * Load a single feed by racing all healthy proxies in parallel.
 * XML proxies (full feeds) are preferred over rss2json (10-item cap).
 * @returns {Promise<{items: Array, source: string}>}
 */
export async function loadFeed(feed) {
  const urls = buildProxyUrls(feed.url);
  const xmlDefs = [
    { name: 'allorigins', run: () => loadXml(urls.allorigins, feed, 'allorigins') },
    { name: 'codetabs', run: () => loadXml(urls.codetabs, feed, 'codetabs') },
  ];
  const jsonDef = { name: 'rss2json', run: () => loadViaRss2Json(feed) };

  const all = [...xmlDefs, jsonDef];
  const healthy = all.filter((d) => !isOpen(d.name));
  const chosen = healthy.length ? healthy : all; // if all tripped, force a retry

  const run = (def) =>
    def.run().then(
      (r) => {
        record(def.name, true);
        return { ...r, quality: def.name === 'rss2json' ? 1 : 2 };
      },
      (e) => {
        record(def.name, false);
        throw e;
      }
    );

  const xmlDefsChosen = chosen.filter((d) => d.name !== 'rss2json');
  const jsonDefChosen = chosen.find((d) => d.name === 'rss2json');

  const xmlPromises = xmlDefsChosen.map(run);
  const racers = [...xmlPromises, ...(jsonDefChosen ? [run(jsonDefChosen)] : [])];

  let first;
  try {
    first = await Promise.any(racers);
  } catch {
    throw new Error('all proxies failed');
  }

  // A full-XML source won, or there are none left to wait for.
  if (first.quality === 2 || !xmlPromises.length) return first;

  // rss2json won quickly — give the richer XML proxies a brief grace window.
  try {
    const better = await withTimeout(Promise.any(xmlPromises), GRACE_MS);
    return better.items.length >= first.items.length ? better : first;
  } catch {
    return first;
  }
}

/**
 * Fetch every feed in small concurrent batches.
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
