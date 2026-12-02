// ---------------------------------------------------------------------------
// useFeedAggregator — orchestrates cached loading, background polling and the
// "new updates" detection for the whole feed set.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchAllFeeds } from '../lib/fetchFeeds';
import { mergeItems, itemKey } from '../lib/utils';
import { CACHE_TTL_MS, loadCache, saveCache } from '../lib/storage';

/** Background poll cadence (10 minutes). */
export const POLL_INTERVAL_MS = 10 * 60 * 1000;

export function useFeedAggregator(feeds) {
  const [items, setItems] = useState([]);
  const [feedStatus, setFeedStatus] = useState({});
  const [lastUpdated, setLastUpdated] = useState(0);
  const [loading, setLoading] = useState(false);
  const [newKeys, setNewKeys] = useState([]);

  const feedsRef = useRef(feeds);
  feedsRef.current = feeds;

  const perFeedRef = useRef(new Map()); // feedId -> items[]
  const statusRef = useRef({}); // feedId -> status object
  const lastUpdatedRef = useRef(0);
  const knownKeysRef = useRef(new Set());
  const hasDataRef = useRef(false);
  const runningRef = useRef(false);
  const lastSignatureRef = useRef('');

  // Recompute aggregate items from the per-feed buffers (enabled feeds only).
  const recompute = useCallback((enabledFeeds) => {
    const combined = mergeItems(...enabledFeeds.map((f) => perFeedRef.current.get(f.id) || []));
    setItems(combined);
    return combined;
  }, []);

  const setStatus = useCallback((feedId, value) => {
    statusRef.current = { ...statusRef.current, [feedId]: value };
    setFeedStatus(statusRef.current);
  }, []);

  const refresh = useCallback(
    async () => {
      if (runningRef.current) return;
      const enabled = feedsRef.current.filter((f) => f.enabled);
      if (!enabled.length) {
        setItems([]);
        return;
      }
      runningRef.current = true;
      setLoading(true);

      try {
        await fetchAllFeeds(enabled, {
          batchSize: 4,
          onFeedDone: (r) => {
            if (r.status === 'loading') {
              setStatus(r.feedId, { ...(statusRef.current[r.feedId] || {}), feed: r.feed, status: 'loading' });
              return;
            }
            perFeedRef.current.set(r.feedId, r.items || []);
            setStatus(r.feedId, r);
            recompute(enabled);
          },
        });
      } catch {
        /* fetchAllFeeds never rejects, but stay defensive */
      }

      const combined = recompute(enabled);

      // Detect freshly arrived items (skip the very first load).
      if (hasDataRef.current) {
        const known = knownKeysRef.current;
        const fresh = combined.filter((it) => !known.has(itemKey(it))).map(itemKey);
        if (fresh.length) setNewKeys((prev) => Array.from(new Set([...prev, ...fresh])));
      }
      knownKeysRef.current = new Set(combined.map(itemKey));
      hasDataRef.current = true;

      const ts = Date.now();
      lastUpdatedRef.current = ts;
      setLastUpdated(ts);
      setLoading(false);
      runningRef.current = false;

      saveCache({ items: combined, feedState: statusRef.current, lastUpdated: ts });
    },
    [recompute, setStatus]
  );

  // --- Hydrate from cache on first mount (instant paint) -------------------
  useEffect(() => {
    const cache = loadCache();
    if (cache) {
      const grouped = new Map();
      for (const item of cache.items) {
        if (!grouped.has(item.feedId)) grouped.set(item.feedId, []);
        grouped.get(item.feedId).push(item);
      }
      perFeedRef.current = grouped;
      statusRef.current = cache.feedState || {};
      knownKeysRef.current = new Set(cache.items.map(itemKey));
      hasDataRef.current = true;
      lastUpdatedRef.current = cache.lastUpdated || cache.savedAt || 0;
      setItems(cache.items);
      setFeedStatus(statusRef.current);
      setLastUpdated(lastUpdatedRef.current);
    }
  }, []);

  // --- Fetch on mount + whenever the enabled feed set changes --------------
  useEffect(() => {
    const enabled = feeds.filter((f) => f.enabled);
    const signature = enabled.map((f) => `${f.id}:${f.url}`).join('|');
    if (signature === lastSignatureRef.current) return;
    lastSignatureRef.current = signature;
    refresh();
  }, [feeds, refresh]);

  // --- Background polling every 10 minutes ---------------------------------
  useEffect(() => {
    const id = setInterval(() => refresh(), POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  // --- Refresh on window focus / when the tab becomes visible again --------
  useEffect(() => {
    const maybeRefresh = () => {
      if (Date.now() - lastUpdatedRef.current > CACHE_TTL_MS) refresh();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') maybeRefresh();
    };
    window.addEventListener('focus', maybeRefresh);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', maybeRefresh);
    return () => {
      window.removeEventListener('focus', maybeRefresh);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', maybeRefresh);
    };
  }, [refresh]);

  const clearNew = useCallback(() => setNewKeys([]), []);

  const newKeySet = useMemo(() => new Set(newKeys), [newKeys]);

  return {
    items,
    feedStatus,
    lastUpdated,
    loading,
    refresh,
    newKeySet,
    newCount: newKeys.length,
    clearNew,
  };
}
