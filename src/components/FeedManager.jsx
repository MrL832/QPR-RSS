import { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Check,
  AlertCircle,
  Youtube,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_LABELS } from '../config/feeds.config';

function statusDot(status) {
  switch (status) {
    case 'loading':
      return 'bg-amber-400 animate-pulse-dot';
    case 'ok':
      return 'bg-emerald-500';
    case 'empty':
      return 'bg-slate-400';
    case 'error':
      return 'bg-rose-500';
    default:
      return 'bg-slate-300 dark:bg-slate-600';
  }
}

/**
 * Feed manager modal — toggle built-ins, add custom RSS/YouTube feeds and
 * export / import the whole configuration as JSON. Everything is localStorage
 * backed (no backend).
 */
export default function FeedManager({
  open,
  onClose,
  feeds,
  feedStatus,
  onToggleFeed,
  onAddFeed,
  onRemoveFeed,
  onReset,
  onExport,
  onImport,
  onEnableAll,
}) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('fan');
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState({ type: '', text: '' });
  const [copied, setCopied] = useState(false);

  // Reset transient form state whenever the modal is (re)opened.
  useEffect(() => {
    if (open) {
      setFormMsg({ type: '', text: '' });
      setImportMsg({ type: '', text: '' });
    }
  }, [open]);

  if (!open) return null;

  const handleAdd = (e) => {
    e.preventDefault();
    const err = onAddFeed({ name, url, category });
    if (err) {
      setFormMsg({ type: 'error', text: err });
    } else {
      setFormMsg({ type: 'ok', text: 'Feed added and enabled.' });
      setName('');
      setUrl('');
    }
  };

  const handleExport = async () => {
    const json = onExport();
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard may be unavailable; the download below still works */
    }
    const blob = new Blob([json], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'qpr-feeds.json';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const handleImport = () => {
    const err = onImport(importText);
    if (err) setImportMsg({ type: 'error', text: err });
    else {
      setImportMsg({ type: 'ok', text: 'Configuration imported.' });
      setImportText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Manage feeds"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-bold">Manage Feeds</h2>
          <button type="button" onClick={onClose} className="btn-ghost !px-2" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Add custom feed */}
          <section>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
              Add a feed
            </h3>
            <form onSubmit={handleAdd} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Display name (optional)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="RSS / Atom feed URL, or a YouTube channel id (UC…)"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <div className="flex items-center gap-3">
                <button type="submit" className="btn-primary">
                  <Plus className="h-4 w-4" />
                  Add feed
                </button>
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Youtube className="h-3.5 w-3.5" />
                  Paste a channel id — the YouTube feed URL is built automatically.
                </span>
              </div>
              {formMsg.text && (
                <p
                  className={`flex items-center gap-1.5 text-sm ${
                    formMsg.type === 'error' ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {formMsg.type === 'error' ? (
                    <AlertCircle className="h-4 w-4" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  {formMsg.text}
                </p>
              )}
            </form>
          </section>

          {/* Feed list */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                Sources ({feeds.filter((f) => f.enabled).length}/{feeds.length} on)
              </h3>
              <div className="flex gap-2">
                <button type="button" onClick={() => onEnableAll(true)} className="btn-ghost !py-1 text-xs">
                  Enable all
                </button>
                <button type="button" onClick={() => onEnableAll(false)} className="btn-ghost !py-1 text-xs">
                  Disable all
                </button>
              </div>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {feeds.map((feed) => {
                const st = feedStatus[feed.id];
                const count = st && st.status === 'ok' ? (st.items ? st.items.length : st.count || 0) : 0;
                return (
                  <li key={feed.id} className="flex items-center gap-3 py-2.5">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${statusDot(st && st.status)}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{feed.name}</p>
                      <p className="truncate text-xs text-slate-400">
                        {CATEGORY_LABELS[feed.category]} · {feed.type} · {count} items
                        {feed.filterKeywords ? ' · keyword-filtered' : ''}
                      </p>
                    </div>
                    {feed.custom && (
                      <button
                        type="button"
                        onClick={() => onRemoveFeed(feed.id)}
                        className="btn-ghost !px-2 !py-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Remove custom feed"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={!!feed.enabled}
                        onChange={() => onToggleFeed(feed.id)}
                        aria-label={`Toggle ${feed.name}`}
                      />
                      <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-qpr-blue dark:bg-slate-700" />
                      <span className="absolute left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Export / import */}
          <section>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">
              Backup &amp; restore
            </h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleExport} className="btn-ghost">
                {copied ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                {copied ? 'Copied JSON' : 'Export config (JSON)'}
              </button>
              <button
                type="button"
                onClick={onReset}
                className="btn-ghost text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <RotateCcw className="h-4 w-4" />
                Reset to defaults
              </button>
            </div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={3}
              placeholder="Paste an exported feed config JSON here to import…"
              className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="mt-2 flex items-center gap-3">
              <button type="button" onClick={handleImport} className="btn-ghost" disabled={!importText.trim()}>
                <Upload className="h-4 w-4" />
                Import config
              </button>
              {importMsg.text && (
                <span
                  className={`flex items-center gap-1.5 text-sm ${
                    importMsg.type === 'error' ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {importMsg.type === 'error' ? (
                    <AlertCircle className="h-4 w-4" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  {importMsg.text}
                </span>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
