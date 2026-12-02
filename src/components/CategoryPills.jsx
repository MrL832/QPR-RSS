import { CATEGORIES, CATEGORY_LABELS } from '../config/feeds.config';

/**
 * Category filter pills (Mainstream, Official, Fan Blog, Podcast, Video).
 * Selecting none = show everything.
 */
export default function CategoryPills({ active, onToggle, counts }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Filter</span>
      {CATEGORIES.map((cat) => {
        const isOn = active.has(cat);
        return (
          <button
            key={cat}
            type="button"
            onClick={() => onToggle(cat)}
            aria-pressed={isOn}
            className={`pill ${
              isOn
                ? 'border-qpr-blue bg-qpr-blue text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-qpr-blue hover:text-qpr-blue dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {CATEGORY_LABELS[cat]}
            {typeof counts[cat] === 'number' && (
              <span className={isOn ? 'text-blue-100' : 'text-slate-400'}>{counts[cat]}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
