import { X, BellRing } from 'lucide-react';

/**
 * Small dismissible toast (used for "New updates available").
 */
export default function Toast({ message, actionLabel, onAction, onDismiss, raised }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className={`fixed left-1/2 z-50 flex -translate-x-1/2 animate-toast-in items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900 ${
        raised ? 'bottom-28' : 'bottom-4'
      }`}
    >
      <BellRing className="h-4 w-4 text-qpr-blue" />
      <span className="font-medium">{message}</span>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="rounded-full bg-qpr-blue px-3 py-1 text-xs font-semibold text-white hover:bg-qpr-blueDark"
        >
          {actionLabel}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
