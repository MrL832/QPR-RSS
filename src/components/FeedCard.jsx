import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Play,
  Pause,
  Youtube,
  Headphones,
  Clock,
} from 'lucide-react';
import { timeAgo, fullDate } from '../lib/utils';
import { CATEGORY_LABELS } from '../config/feeds.config';

/** Per-category badge styling. */
const CATEGORY_STYLE = {
  mainstream: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  official: 'bg-qpr-blue/10 text-qpr-blue dark:bg-qpr-blue/25 dark:text-blue-200',
  fan: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  podcast: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  video: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};

function CategoryIcon({ category, className }) {
  if (category === 'podcast') return <Headphones className={className} />;
  if (category === 'video') return <Youtube className={className} />;
  return null;
}

export default function FeedCard({ item, isSaved, onToggleSave, isNew, isPlaying, onPlay }) {
  const badge = CATEGORY_STYLE[item.category] || CATEGORY_STYLE.mainstream;
  const isPodcast = !!item.audioUrl;

  return (
    <article className="card flex flex-col overflow-hidden sm:flex-row">
      {item.image ? (
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          className="relative block h-40 w-full shrink-0 overflow-hidden bg-slate-100 sm:h-auto sm:w-44 dark:bg-slate-800"
        >
          <img
            src={item.image}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </a>
      ) : (
        <div className="hidden w-2 shrink-0 bg-qpr-blue sm:block" aria-hidden="true" />
      )}

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
          <span className={`pill border-transparent ${badge}`}>
            <CategoryIcon category={item.category} className="h-3.5 w-3.5" />
            {CATEGORY_LABELS[item.category] || 'News'}
          </span>
          {isPodcast && item.durationLabel && (
            <span className="pill border-transparent bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5" />
              {item.durationLabel}
            </span>
          )}
          {isNew && (
            <span className="pill border-transparent bg-qpr-blue text-white">New</span>
          )}
        </div>

        <h3 className="text-base font-semibold leading-snug">
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-qpr-blue dark:hover:text-blue-300"
          >
            {item.title}
          </a>
        </h3>

        {item.summary && (
          <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-400">
            {item.summary}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-600 dark:text-slate-300">{item.feedName}</span>
          {item.published > 0 && (
            <span title={fullDate(item.published)}>· {timeAgo(item.published)}</span>
          )}
          {item.author && <span className="truncate">· {item.author}</span>}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {isPodcast && (
            <button
              type="button"
              onClick={() => onPlay(item)}
              className="btn-primary"
              aria-label={isPlaying ? 'Pause episode' : 'Play episode'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isPlaying ? 'Pause' : 'Play Episode'}
            </button>
          )}

          {item.link && (
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              <ExternalLink className="h-4 w-4" />
              {isPodcast ? 'Episode page' : item.isVideo ? 'Watch' : 'Read'}
            </a>
          )}

          <button
            type="button"
            onClick={() => onToggleSave(item)}
            className={`btn-ghost ${isSaved ? 'text-qpr-blue dark:text-blue-300' : ''}`}
            aria-pressed={isSaved}
            aria-label={isSaved ? 'Remove bookmark' : 'Save for later'}
          >
            {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            {isSaved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>
    </article>
  );
}
