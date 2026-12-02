import { CATEGORY_LABELS } from '../config/feeds.config';

/** Colour + label for a per-source status. */
function statusMeta(status) {
  switch (status) {
    case 'loading':
      return { dot: 'bg-amber-400 animate-pulse-dot', label: 'Fetching…' };
    case 'ok':
      return { dot: 'bg-emerald-500', label: 'Live' };
    case 'empty':
      return { dot: 'bg-slate-400', label: 'No QPR items' };
    case 'error':
      return { dot: 'bg-rose-500', label: 'Unavailable' };
    default:
      return { dot: 'bg-slate-300 dark:bg-slate-600', label: 'Idle' };
  }
}

/**
 * At-a-glance per-source status strip (subtle status dot per feed).
 */
export default function SourceStatusStrip({ feeds, feedStatus }) {
  const enabled = feeds.filter((f) => f.enabled);
  if (!enabled.length) return null;

  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {enabled.map((feed) => {
        const st = feedStatus[feed.id];
        const { dot, label } = statusMeta(st && st.status);
        const count = st && st.status === 'ok' ? (st.items ? st.items.length : st.count || 0) : 0;
        return (
          <div
            key={feed.id}
            title={`${feed.name} — ${st && st.error ? st.error : label}${
              st && st.source ? ` (via ${st.source})` : ''
            }`}
            className="flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
            <span className="max-w-[10rem] truncate font-medium text-slate-600 dark:text-slate-300">
              {feed.name}
            </span>
            <span className="text-slate-400">
              {CATEGORY_LABELS[feed.category]}
              {count ? ` · ${count}` : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
}
