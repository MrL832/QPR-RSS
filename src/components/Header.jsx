import { RefreshCw, Moon, Sun, BellRing, Settings, Radio } from 'lucide-react';
import { timeAgo } from '../lib/utils';

/**
 * QPR-branded sticky header with the royal-blue + white hoops motif.
 */
export default function Header({
  lastUpdated,
  loading,
  onRefresh,
  theme,
  onToggleTheme,
  newCount,
  onShowNew,
  onOpenManager,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-qpr-blueDark/40 bg-qpr-blue text-white shadow-lg">
      {/* White horizontal hoops motif overlay */}
      <div className="qpr-hoops">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white shadow-sm">
              <span className="text-lg font-black leading-none text-qpr-blue">QPR</span>
            </div>
            <div>
              <h1 className="text-lg font-extrabold leading-tight tracking-tight sm:text-xl">
                QPR Feed Hub
              </h1>
              <p className="flex items-center gap-1.5 text-xs text-blue-100">
                <Radio className="h-3.5 w-3.5" />
                Queens Park Rangers — news, blogs, podcasts &amp; video
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {newCount > 0 && (
              <button
                type="button"
                onClick={onShowNew}
                className="btn animate-toast-in bg-white text-qpr-blue hover:bg-blue-50"
                title="Jump to the newest updates"
              >
                <BellRing className="h-4 w-4" />
                {newCount} new
              </button>
            )}

            <span className="hidden text-xs text-blue-100 sm:inline">
              {loading ? 'Updating…' : lastUpdated ? `Updated ${timeAgo(lastUpdated)}` : 'Not updated yet'}
            </span>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="btn bg-white/15 text-white hover:bg-white/25"
              title="Refresh all feeds now"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Now</span>
            </button>

            <button
              type="button"
              onClick={onOpenManager}
              className="btn bg-white/15 text-white hover:bg-white/25"
              title="Manage feeds"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Feeds</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="btn bg-white/15 text-white hover:bg-white/25"
              title="Toggle dark mode"
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
