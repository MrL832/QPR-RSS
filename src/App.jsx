import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header';
import Tabs from './components/Tabs';
import CategoryPills from './components/CategoryPills';
import SourceStatusStrip from './components/SourceStatusStrip';
import FeedList from './components/FeedList';
import AudioPlayer from './components/AudioPlayer';
import FeedManager from './components/FeedManager';
import Toast from './components/Toast';
import { useFeedConfig } from './hooks/useFeedConfig';
import { useFeedAggregator } from './hooks/useFeedAggregator';
import { useSavedItems } from './hooks/useSavedItems';
import { useDarkMode } from './hooks/useDarkMode';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { CATEGORIES } from './config/feeds.config';

/** Tab definitions and the categories each tab includes (null = everything). */
const TABS = [
  { id: 'all', label: 'All Updates', cats: null },
  { id: 'main', label: 'Mainstream & Official', cats: ['mainstream', 'official'] },
  { id: 'fan', label: 'Fan Blogs & Opinion', cats: ['fan'] },
  { id: 'media', label: 'Podcasts & Video', cats: ['podcast', 'video'] },
  { id: 'saved', label: 'Saved', cats: null },
];

export default function App() {
  const { feeds, toggleFeed, enableAll, addFeed, removeFeed, resetConfig, exportConfig, importConfig } =
    useFeedConfig();
  const agg = useFeedAggregator(feeds);
  const { saved, isSaved, toggleSave, clearSaved } = useSavedItems();
  const { theme, toggle: toggleTheme } = useDarkMode();
  const player = useAudioPlayer();

  const [activeTab, setActiveTab] = useState('all');
  const [activeCats, setActiveCats] = useState(() => new Set());
  const [managerOpen, setManagerOpen] = useState(false);
  const [toast, setToast] = useState('');

  const listAnchorRef = useRef(null);
  const shownNewRef = useRef(0);
  const toastTimerRef = useRef(null);

  // --- "New updates available" toast when fresh items arrive ---------------
  useEffect(() => {
    if (agg.newCount > shownNewRef.current) {
      shownNewRef.current = agg.newCount;
      setToast(`${agg.newCount} new update${agg.newCount > 1 ? 's' : ''} available`);
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(''), 9000);
    }
  }, [agg.newCount]);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  const dismissToast = useCallback(() => {
    setToast('');
    agg.clearNew();
    shownNewRef.current = 0;
  }, [agg]);

  const showNew = useCallback(() => {
    setActiveTab('all');
    listAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    dismissToast();
  }, [dismissToast]);

  // --- Category pill toggling ---------------------------------------------
  const toggleCat = useCallback((cat) => {
    setActiveCats((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }, []);

  // --- Filtering -----------------------------------------------------------
  const tabDef = TABS.find((t) => t.id === activeTab) || TABS[0];

  const baseItems = activeTab === 'saved' ? saved : agg.items;

  const visibleItems = useMemo(() => {
    let list = baseItems;
    if (tabDef.cats) list = list.filter((it) => tabDef.cats.includes(it.category));
    if (activeCats.size) list = list.filter((it) => activeCats.has(it.category));
    return list;
  }, [baseItems, tabDef, activeCats]);

  // --- Counts --------------------------------------------------------------
  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const cat of CATEGORIES) counts[cat] = 0;
    for (const it of agg.items) if (counts[it.category] != null) counts[it.category] += 1;
    return counts;
  }, [agg.items]);

  const tabs = useMemo(
    () =>
      TABS.map((t) => {
        if (t.id === 'saved') return { ...t, count: saved.length };
        if (!t.cats) return { ...t, count: agg.items.length };
        return { ...t, count: agg.items.filter((it) => t.cats.includes(it.category)).length };
      }),
    [agg.items, saved.length]
  );

  const handlePlay = useCallback(
    (item) => {
      player.play(item);
    },
    [player]
  );

  const playerPadding = player.current ? 'pb-32' : 'pb-12';

  return (
    <div className={`min-h-screen ${playerPadding}`}>
      <Header
        lastUpdated={agg.lastUpdated}
        loading={agg.loading}
        onRefresh={agg.refresh}
        theme={theme}
        onToggleTheme={toggleTheme}
        newCount={agg.newCount}
        onShowNew={showNew}
        onOpenManager={() => setManagerOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-5">
        <div className="mb-4 space-y-3">
          <Tabs tabs={tabs} active={activeTab} onChange={setActiveTab} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <CategoryPills active={activeCats} onToggle={toggleCat} counts={categoryCounts} />
            {activeCats.size > 0 && (
              <button
                type="button"
                onClick={() => setActiveCats(new Set())}
                className="text-xs font-semibold text-qpr-blue hover:underline dark:text-blue-300"
              >
                Clear filters
              </button>
            )}
          </div>
          <SourceStatusStrip feeds={feeds} feedStatus={agg.feedStatus} />
        </div>

        <FeedList
          items={visibleItems}
          loading={agg.loading}
          isSaved={isSaved}
          onToggleSave={toggleSave}
          newKeySet={agg.newKeySet}
          playingId={player.current ? player.current.id : null}
          onPlay={handlePlay}
          listAnchorRef={listAnchorRef}
          showClearSaved={activeTab === 'saved'}
          onClearSaved={clearSaved}
          emptyTitle={
            activeTab === 'saved'
              ? 'No bookmarks yet'
              : 'No QPR updates to show'
          }
          emptyHint={
            activeTab === 'saved'
              ? 'Tap “Save” on any article or episode to keep it here.'
              : 'Feeds may still be loading, or match no items right now. Try refreshing or enabling more sources.'
          }
        />

        <footer className="mt-10 border-t border-slate-200 pt-5 text-xs text-slate-400 dark:border-slate-800">
          <p>
            QPR Feed Hub is a 100% static, client-side app — every feed is fetched directly in
            your browser via public CORS proxies, then cached locally for 10 minutes. No server,
            no tracking.
          </p>
          <p className="mt-1">
            Not affiliated with Queens Park Rangers FC. All articles, audio and video belong to
            their respective owners.
          </p>
        </footer>
      </main>

      <FeedManager
        open={managerOpen}
        onClose={() => setManagerOpen(false)}
        feeds={feeds}
        feedStatus={agg.feedStatus}
        onToggleFeed={toggleFeed}
        onAddFeed={addFeed}
        onRemoveFeed={removeFeed}
        onReset={resetConfig}
        onExport={exportConfig}
        onImport={importConfig}
        onEnableAll={enableAll}
      />

      <AudioPlayer player={player} />

      <Toast
        message={toast}
        actionLabel="Show"
        onAction={showNew}
        onDismiss={dismissToast}
        raised={!!player.current}
      />
    </div>
  );
}
