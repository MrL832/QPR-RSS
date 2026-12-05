// ---------------------------------------------------------------------------
// useFeedConfig — persisted feed configuration (built-in toggles + custom feeds)
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_FEEDS,
  normalizeFeedUrl,
  inferFeedType,
} from '../config/feeds.config';
import { loadFeedConfig, saveFeedConfig } from '../lib/storage';

/**
 * Reconcile a stored config with the shipped defaults.
 *
 * Built-in feeds are always taken from the latest DEFAULT_FEEDS so that fixes
 * we ship (corrected URLs, added filterKeywords, removed sources, …) reach
 * returning users — we only preserve the user's `enabled` toggle. Only the
 * user's own custom feeds are appended back; anything else in storage that is
 * no longer shipped (i.e. a removed built-in) is dropped.
 */
function mergeWithDefaults(stored) {
  const byId = new Map(stored.map((f) => [f.id, f]));
  const merged = DEFAULT_FEEDS.map((def) => {
    const existing = byId.get(def.id);
    return existing ? { ...def, enabled: existing.enabled } : { ...def };
  });
  const builtinIds = new Set(DEFAULT_FEEDS.map((f) => f.id));
  const extras = stored.filter((f) => !builtinIds.has(f.id) && f.custom);
  return [...merged, ...extras];
}

export function useFeedConfig() {
  const [feeds, setFeeds] = useState(() => {
    const stored = loadFeedConfig();
    if (stored) return mergeWithDefaults(stored);
    return DEFAULT_FEEDS.map((f) => ({ ...f }));
  });

  // Persist any change to the feed configuration.
  useEffect(() => {
    saveFeedConfig(feeds);
  }, [feeds]);

  const toggleFeed = useCallback((id) => {
    setFeeds((prev) => prev.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f)));
  }, []);

  const enableAll = useCallback((on) => {
    setFeeds((prev) => prev.map((f) => ({ ...f, enabled: on })));
  }, []);

  /**
   * Add a custom feed. `input` may be a raw URL, a YouTube channel_id, a
   * YouTube channel page URL or a "UC..." id — all normalised automatically.
   * Returns an error string, or '' on success.
   */
  const addFeed = useCallback(({ name, url, category }) => {
    const normalizedUrl = normalizeFeedUrl(url);
    if (!normalizedUrl) return 'Please enter a feed URL or YouTube channel id.';
    if (!/^https?:\/\//i.test(normalizedUrl)) {
      return 'That does not look like a valid URL or YouTube channel id.';
    }
    let created = '';
    setFeeds((prev) => {
      if (prev.some((f) => f.url === normalizedUrl)) {
        created = 'That feed is already in your list.';
        return prev;
      }
      const type = inferFeedType(normalizedUrl);
      const feed = {
        id: `custom-${Date.now()}`,
        name: (name || '').trim() || normalizedUrl.replace(/^https?:\/\//, '').split('/')[0],
        url: normalizedUrl,
        category: category || (type === 'youtube' ? 'video' : type === 'podcast' ? 'podcast' : 'fan'),
        type,
        enabled: true,
        custom: true,
      };
      created = '';
      return [...prev, feed];
    });
    return created;
  }, []);

  const removeFeed = useCallback((id) => {
    setFeeds((prev) => prev.filter((f) => f.id !== id || !f.custom));
  }, []);

  const resetConfig = useCallback(() => {
    setFeeds(DEFAULT_FEEDS.map((f) => ({ ...f })));
  }, []);

  /** Export the current config as a JSON string. */
  const exportConfig = useCallback(() => JSON.stringify(feeds, null, 2), [feeds]);

  /**
   * Import a config JSON string. Returns an error string, or '' on success.
   */
  const importConfig = useCallback((json) => {
    try {
      const parsed = JSON.parse(json);
      const list = Array.isArray(parsed) ? parsed : parsed.feeds;
      if (!Array.isArray(list)) return 'JSON must be an array of feed objects.';
      const clean = list
        .filter((f) => f && typeof f.url === 'string')
        .map((f, i) => ({
          id: f.id || `imported-${Date.now()}-${i}`,
          name: f.name || f.url,
          url: f.url,
          category: f.category || 'fan',
          type: f.type || inferFeedType(f.url),
          filterKeywords: f.filterKeywords,
          enabled: f.enabled !== false,
          custom: !!f.custom,
        }));
      if (!clean.length) return 'No valid feeds found in the JSON.';
      setFeeds(clean);
      return '';
    } catch {
      return 'Could not parse that JSON.';
    }
  }, []);

  return {
    feeds,
    toggleFeed,
    enableAll,
    addFeed,
    removeFeed,
    resetConfig,
    exportConfig,
    importConfig,
  };
}
