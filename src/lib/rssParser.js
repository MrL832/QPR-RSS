// ---------------------------------------------------------------------------
// rssParser.js — browser-native XML / RSS / Atom / iTunes parser
// ---------------------------------------------------------------------------
// Uses the native DOMParser so there are NO node-only dependencies that would
// break the Vite bundle (this app is 100% client side). Handles:
//   * RSS 2.0 / RSS 1.0 (RDF)
//   * Atom 1.0 (incl. YouTube feeds)
//   * iTunes podcast extensions (<enclosure>, <itunes:duration>, <itunes:image>)
// ---------------------------------------------------------------------------

/** Local name of an element, ignoring any namespace prefix. */
function localName(node) {
  if (!node) return '';
  return node.localName || node.nodeName.split(':').pop();
}

/** Direct child elements matching a local name. */
function children(parent, name) {
  if (!parent) return [];
  const out = [];
  for (const node of parent.childNodes) {
    if (node.nodeType === 1 && localName(node) === name) out.push(node);
  }
  return out;
}

/** First direct child element matching a local name (or null). */
function child(parent, name) {
  return children(parent, name)[0] || null;
}

/** Text content of the first matching direct child. */
function childText(parent, name) {
  const el = child(parent, name);
  return el ? el.textContent.trim() : '';
}

/** First descendant element (any depth) matching a local name, or []. */
function deepElements(parent, name) {
  if (!parent || !parent.getElementsByTagNameNS) return [];
  return Array.from(parent.getElementsByTagNameNS('*', name));
}

/** Text of the first descendant element at any depth (e.g. media:group > ...). */
function deepText(parent, name) {
  const nodes = deepElements(parent, name);
  return nodes.length ? nodes[0].textContent.trim() : '';
}

/** Attribute value by local name (namespace agnostic), or ''. */
function attr(el, name) {
  if (!el) return '';
  if (el.hasAttribute && el.hasAttribute(name)) return el.getAttribute(name) || '';
  // Fall back to a namespace-stripped scan (e.g. xlink:href -> href).
  if (el.attributes) {
    for (const a of el.attributes) {
      if (localName(a) === name) return a.value || '';
    }
  }
  return '';
}

/** Convert an HTML string to plain text (used for summaries / search text). */
export function htmlToText(html) {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body ? doc.body.textContent : '').replace(/\s+/g, ' ').trim();
  } catch {
    return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

/** Find the first <img src> inside an HTML fragment. */
function firstImageFromHtml(html) {
  if (!html || !/<img/i.test(html)) return '';
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const img = doc.querySelector('img');
    return img ? img.getAttribute('src') || '' : '';
  } catch {
    return '';
  }
}

/**
 * Parse a date string (RFC-822 for RSS, ISO-8601 for Atom) into epoch ms.
 * Returns 0 when it cannot be parsed so callers can fall back gracefully.
 */
export function parseDate(input) {
  if (!input) return 0;
  const t = Date.parse(input);
  return Number.isNaN(t) ? 0 : t;
}

/** Format a duration in seconds as m:ss or h:mm:ss. */
export function formatDuration(totalSeconds) {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Parse an <itunes:duration> value ("HH:MM:SS" | "MM:SS" | seconds). */
export function parseDuration(raw) {
  if (!raw) return 0;
  const value = String(raw).trim();
  if (!value) return 0;
  if (/^\d+$/.test(value)) return parseInt(value, 10);
  const parts = value.split(':').map((p) => parseInt(p, 10) || 0);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

/** Heuristic: does this URL look like an audio file/enclosure? */
function looksLikeAudio(url, type) {
  if (!url) return false;
  if (type && /audio|mpeg|mp3|m4a|ogg|aac/i.test(type)) return true;
  return /\.(mp3|m4a|m4b|aac|ogg|oga|opus|wav)(\?|$)/i.test(url);
}

/** Pick the best link for an item (RSS <link> or Atom <link rel=alternate>). */
function extractLink(item, isAtom) {
  if (isAtom) {
    const links = children(item, 'link');
    const alternate =
      links.find((l) => attr(l, 'rel') === 'alternate') || links.find((l) => !attr(l, 'rel'));
    return alternate ? attr(alternate, 'href') : '';
  }
  // RSS: prefer a text <link>, else an <atom:link href>.
  const direct = childText(item, 'link');
  if (direct) return direct;
  const atomLink = children(item, 'link').find((l) => attr(l, 'href'));
  return atomLink ? attr(atomLink, 'href') : '';
}

/** Extract audio enclosure info (RSS <enclosure> / Atom <link rel=enclosure>). */
function extractAudio(item, isAtom) {
  if (isAtom) {
    const enc = children(item, 'link').find(
      (l) => attr(l, 'rel') === 'enclosure' && looksLikeAudio(attr(l, 'href'), attr(l, 'type'))
    );
    return enc ? { url: attr(enc, 'href'), type: attr(enc, 'type') } : { url: '', type: '' };
  }
  for (const enc of children(item, 'enclosure')) {
    const url = attr(enc, 'url');
    if (looksLikeAudio(url, attr(enc, 'type'))) {
      return { url, type: attr(enc, 'type') };
    }
  }
  return { url: '', type: '' };
}

/** Extract a representative image for an item. */
function extractImage(item, contentHtml, isAtom) {
  // iTunes / IMDb style thumbnail.
  const itunesImage = child(item, 'image');
  if (itunesImage) {
    const href = attr(itunesImage, 'href') || itunesImage.textContent.trim();
    if (href) return href;
  }
  // Media RSS thumbnail / content — direct child or nested (e.g. media:group).
  for (const name of ['thumbnail', 'content']) {
    const els = [...children(item, name), ...deepElements(item, name)];
    for (const el of els) {
      const url = attr(el, 'url');
      if (url && attr(el, 'medium') !== 'audio') return url;
    }
  }
  // Image enclosure.
  const enc = children(item, 'enclosure').find((e) => /image/i.test(attr(e, 'type')));
  if (enc) return attr(enc, 'url');
  // Fall back to the first <img> in the content.
  return firstImageFromHtml(contentHtml);
}

/** Extract a YouTube video id from a yt:videoId element or the link. */
function extractYouTubeId(item, link) {
  const idEl = childText(item, 'videoId'); // yt:videoId -> localName "videoId"
  if (idEl) return idEl;
  const m = (link || '').match(/[?&]v=([\w-]{11})/);
  return m ? m[1] : '';
}

/**
 * Normalise a single RSS/Atom item element into the app's item shape.
 * @param {Element} item  the <item> / <entry> element
 * @param {object} feed   the feed config entry
 * @param {boolean} isAtom whether the source is an Atom feed
 */
function normalizeItem(item, feed, isAtom) {
  const title = childText(item, 'title') || '(untitled)';
  const link = extractLink(item, isAtom);

  // Date: RSS uses <pubDate>, Atom uses <published>/<updated>.
  const published =
    parseDate(childText(item, 'pubDate')) ||
    parseDate(childText(item, 'published')) ||
    parseDate(childText(item, 'updated')) ||
    parseDate(childText(item, 'date')) ||
    0;

  // Content: prefer full content over summary (direct child, then nested).
  const contentHtml =
    childText(item, 'encoded') || // content:encoded
    deepText(item, 'encoded') ||
    childText(item, isAtom ? 'content' : 'description') ||
    deepText(item, isAtom ? 'content' : 'description') ||
    childText(item, 'content') ||
    childText(item, 'description') ||
    childText(item, 'summary') ||
    '';
  const summaryText = htmlToText(
    childText(item, 'summary') ||
      childText(item, 'description') ||
      deepText(item, 'description') ||
      contentHtml
  );

  const author =
    childText(item, 'creator') || // dc:creator
    (isAtom ? deepText(item, 'name') : '') || // Atom <author><name>
    childText(item, 'author') ||
    deepText(item, 'author') ||
    '';

  const audio = extractAudio(item, isAtom);
  const image = extractImage(item, contentHtml, isAtom);
  const youtubeId = feed.type === 'youtube' ? extractYouTubeId(item, link) : '';
  const duration = parseDuration(childText(item, 'duration')); // itunes:duration

  const guid = childText(item, 'guid') || childText(item, 'id') || link || '';

  return {
    id: `${feed.id}::${guid || title}`,
    feedId: feed.id,
    feedName: feed.name,
    category: feed.category,
    type: feed.type,
    title: htmlToText(title) || title,
    link,
    author,
    published,
    publishedISO: published ? new Date(published).toISOString() : '',
    summary: summaryText.slice(0, 500),
    content: contentHtml,
    image,
    audioUrl: audio.url,
    audioType: audio.type,
    duration,
    durationLabel: duration ? formatDuration(duration) : '',
    youtubeId,
    isPodcast: feed.type === 'podcast' || !!audio.url,
    isVideo: feed.type === 'youtube' || !!youtubeId,
  };
}

/**
 * Parse a raw XML string into a normalised item array for a given feed.
 * @param {string} xmlText raw feed XML
 * @param {object} feed    feed config entry
 * @returns {Array<object>} normalised items
 */
export function parseFeedXml(xmlText, feed) {
  if (!xmlText || typeof xmlText !== 'string') return [];

  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const err = doc.querySelector('parsererror');
  if (err) throw new Error(`XML parse error for "${feed.name}"`);

  const root = doc.documentElement;
  const rootName = localName(root);
  const isAtom = rootName === 'feed';

  const rawItems = isAtom
    ? Array.from(doc.getElementsByTagName('entry'))
    : Array.from(doc.getElementsByTagName('item'));

  return rawItems
    .map((el) => normalizeItem(el, feed, isAtom))
    .filter((it) => it.title && (it.link || it.audioUrl || it.youtubeId));
}

/**
 * Compile the QPR filter regexes once per keyword list.
 * Uses \b word boundaries so "QPR" does not match unrelated substrings and
 * "R's" is matched literally.
 */
function buildKeywordRegex(keywords) {
  const escaped = keywords
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return new RegExp(`(?:\\b|^)(?:${escaped})(?:\\b|$)`, 'i');
}

/**
 * Filter items down to QPR-relevant ones using the feed's keyword list.
 * Matches against title + summary + content text.
 */
export function applyKeywordFilter(items, feed) {
  if (!feed.filterKeywords || feed.filterKeywords.length === 0) return items;
  const regex = buildKeywordRegex(feed.filterKeywords);
  return items.filter((item) => regex.test(`${item.title} ${item.summary}`));
}
