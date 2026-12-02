import { Play, Pause, RotateCcw, RotateCw, X, Loader2, Headphones } from 'lucide-react';
import { formatDuration } from '../lib/rssParser';

/**
 * Persistent bottom audio bar for podcast playback.
 */
export default function AudioPlayer({ player }) {
  const {
    current,
    playing,
    rate,
    currentTime,
    duration,
    buffering,
    error,
    toggle,
    seek,
    skip,
    cycleRate,
    close,
  } = player;

  if (!current) return null;

  const pct = duration ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 shadow-2xl backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
        {/* Now playing */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-qpr-blue text-white">
            {current.image ? (
              <img src={current.image} alt="" className="h-full w-full object-cover" />
            ) : (
              <Headphones className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold" title={current.title}>
              {current.title}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {current.feedName}
              {error ? ` — ${error}` : buffering ? ' — buffering…' : ''}
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => skip(-15)}
            className="btn-ghost !px-2.5"
            title="Back 15 seconds"
            aria-label="Back 15 seconds"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="text-xs font-bold">15</span>
          </button>

          <button
            type="button"
            onClick={toggle}
            className="btn-primary h-11 w-11 !rounded-full !px-0"
            title={playing ? 'Pause' : 'Play'}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {buffering ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : playing ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => skip(15)}
            className="btn-ghost !px-2.5"
            title="Forward 15 seconds"
            aria-label="Forward 15 seconds"
          >
            <span className="text-xs font-bold">15</span>
            <RotateCw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={cycleRate}
            className="btn-ghost w-14 tabular-nums"
            title="Playback speed"
            aria-label="Change playback speed"
          >
            {rate}x
          </button>
        </div>

        {/* Scrubber */}
        <div className="flex flex-1 items-center gap-3">
          <span className="w-10 shrink-0 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {formatDuration(currentTime)}
          </span>
          <div className="relative flex-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div className="h-full rounded-full bg-qpr-blue" style={{ width: `${pct}%` }} />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={1}
              value={currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              className="scrubber absolute inset-0 h-1.5 w-full cursor-pointer appearance-none bg-transparent"
              aria-label="Seek"
            />
          </div>
          <span className="w-10 shrink-0 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {duration ? formatDuration(duration) : '--:--'}
          </span>
        </div>

        <button
          type="button"
          onClick={close}
          className="btn-ghost !px-2.5 self-start sm:self-auto"
          title="Close player"
          aria-label="Close player"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
