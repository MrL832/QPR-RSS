// ---------------------------------------------------------------------------
// storage.js — localStorage helpers, TTL cache, persisted user preferences
// ---------------------------------------------------------------------------

/** Parsed feed items are cached for 10 minutes for instant page loads. */
export const CACHE_TTL_MS = 10 * 60 * 1000;

export const STORAGE_KEYS = {
  cache: 'qpr.cache.v1',
  saved: 'qpr.saved.v1',
  feeds: 'qpr.feeds.v1',
  theme: 'qpr.theme.v1',
  player: 'qpr.player.v1',
};

/** Read + JSON.parse a key, returning `fallback` on any error. */
export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** JSON.stringify + write a key, swallowing quota/availability errors. */
export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Remove a key. */
export function removeKey(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

// --- Feed item cache -------------------------------------------------------

/**
 * Trim an item before caching so we stay well within the ~5MB localStorage
 * budget (content HTML is the big offender and is not needed for the list UI).
 */
function trimItemForCache(item) {
  const { content, ...rest } = item; // drop full content HTML
  return rest;
}

/**
 * Reduce a live per-feed status object to a cache-safe shape: drop the full
 * `items` array (already stored separately) and keep only a lightweight count.
 */
function slimStatus(feedState) {
  const out = {};
  for (const [id, st] of Object.entries(feedState || {})) {
    if (!st) continue;
    out[id] = {
      feedId: id,
      feed: st.feed,
      status: st.status,
      source: st.source,
      error: st.error,
      fetchedAt: st.fetchedAt,
      count: st.items ? st.items.length : st.count || 0,
    };
  }
  return out;
}

/**
 * Persist the aggregated items + per-feed statuses.
 * @param {{items:Array, feedState:object, lastUpdated:number}} payload
 */
export function saveCache({ items, feedState, lastUpdated }) {
  const trimmed = items.slice(0, 800).map(trimItemForCache);
  return writeJSON(STORAGE_KEYS.cache, {
    savedAt: Date.now(),
    lastUpdated,
    items: trimmed,
    feedState: slimStatus(feedState),
  });
}

/** Load the cached payload, or null if absent/corrupt. */
export function loadCache() {
  const cache = readJSON(STORAGE_KEYS.cache, null);
  if (!cache || !Array.isArray(cache.items)) return null;
  return cache;
}

/** True when the cache is younger than the TTL. */
export function isCacheFresh(cache) {
  return !!cache && Date.now() - (cache.savedAt || 0) < CACHE_TTL_MS;
}

// --- Saved / bookmarks -----------------------------------------------------

/** Load saved (bookmarked) items. */
export function loadSaved() {
  const saved = readJSON(STORAGE_KEYS.saved, []);
  return Array.isArray(saved) ? saved : [];
}

/** Persist saved items. */
export function saveSaved(items) {
  return writeJSON(STORAGE_KEYS.saved, items);
}

// --- Feed configuration ----------------------------------------------------

/**
 * Load the persisted feed configuration. Returns null the first time so the
 * caller can seed it from DEFAULT_FEEDS.
 */
export function loadFeedConfig() {
  const feeds = readJSON(STORAGE_KEYS.feeds, null);
  return Array.isArray(feeds) && feeds.length ? feeds : null;
}

/** Persist the feed configuration (built-in toggles + custom feeds). */
export function saveFeedConfig(feeds) {
  return writeJSON(STORAGE_KEYS.feeds, feeds);
}

// --- Preferences -----------------------------------------------------------

export function loadTheme() {
  return readJSON(STORAGE_KEYS.theme, null);
}

export function saveTheme(theme) {
  return writeJSON(STORAGE_KEYS.theme, theme);
}

export function loadPlayerPrefs() {
  return readJSON(STORAGE_KEYS.player, { rate: 1 });
}

export function savePlayerPrefs(prefs) {
  return writeJSON(STORAGE_KEYS.player, prefs);
}
