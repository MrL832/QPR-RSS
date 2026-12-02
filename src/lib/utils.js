// ---------------------------------------------------------------------------
// utils.js — small shared helpers (time formatting, dedupe, merging)
// ---------------------------------------------------------------------------

/** Relative "time ago" string for a millisecond timestamp. */
export function timeAgo(ms) {
  if (!ms) return '';
  const diff = Date.now() - ms;
  if (diff < 0) return 'just now';
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  const week = Math.floor(day / 7);
  if (week < 5) return `${week}w ago`;
  return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Full readable date for tooltips. */
export function fullDate(ms) {
  if (!ms) return '';
  return new Date(ms).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** A stable dedupe key for an item (prefer the canonical link). */
export function itemKey(item) {
  return item.link ? `link:${item.link}` : `id:${item.id}`;
}

/**
 * Merge item lists, de-duplicating by canonical link/id and keeping the
 * "richest" version of a duplicated item (one that carries audio/imagery).
 * Returns a new array sorted by published date (newest first).
 */
export function mergeItems(...lists) {
  const map = new Map();
  for (const list of lists) {
    for (const item of list || []) {
      const key = itemKey(item);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, item);
      } else if (!existing.audioUrl && item.audioUrl) {
        map.set(key, item);
      } else if (!existing.image && item.image) {
        map.set(key, { ...existing, image: item.image });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => (b.published || 0) - (a.published || 0));
}

/** Is a date within the last N days? */
export function withinDays(ms, days) {
  if (!ms) return false;
  return Date.now() - ms <= days * 24 * 60 * 60 * 1000;
}

/** Format a count for badges. */
export function formatCount(n) {
  if (n > 99) return '99+';
  return String(n);
}
