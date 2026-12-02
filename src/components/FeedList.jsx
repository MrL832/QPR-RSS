import { Loader2, Inbox, BookmarkX } from 'lucide-react';
import FeedCard from './FeedCard';
import { itemKey } from '../lib/utils';

/** Skeleton card shown while the first fetch is in flight. */
function SkeletonCard() {
  return (
    <div className="card flex animate-pulse gap-4 p-4">
      <div className="h-24 w-32 shrink-0 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="flex-1 space-y-3 py-1">
        <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

export default function FeedList({
  items,
  loading,
  isSaved,
  onToggleSave,
  newKeySet,
  playingId,
  onPlay,
  emptyTitle = 'Nothing here yet',
  emptyHint = 'Try enabling more feeds or refreshing.',
  showClearSaved,
  onClearSaved,
  listAnchorRef,
}) {
  const showSkeleton = loading && items.length === 0;

  if (showSkeleton) {
    return (
      <div className="space-y-3" aria-busy="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="card flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
        <Inbox className="h-10 w-10 text-slate-300 dark:text-slate-600" />
        <h3 className="text-base font-semibold">{emptyTitle}</h3>
        <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{emptyHint}</p>
        {showClearSaved && (
          <button type="button" onClick={onClearSaved} className="btn-ghost mt-2">
            <BookmarkX className="h-4 w-4" />
            Clear bookmarks
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={listAnchorRef} className="space-y-3">
      {loading && (
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Checking for new items…
        </div>
      )}
      {items.map((item) => (
        <FeedCard
          key={item.id}
          item={item}
          isSaved={isSaved(item.id)}
          onToggleSave={onToggleSave}
          isNew={newKeySet.has(itemKey(item))}
          isPlaying={playingId === item.id}
          onPlay={onPlay}
        />
      ))}
    </div>
  );
}
