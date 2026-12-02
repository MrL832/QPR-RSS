// ---------------------------------------------------------------------------
// useDarkMode — persisted dark-mode toggle (class strategy on <html>)
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useState } from 'react';
import { loadTheme, saveTheme } from '../lib/storage';

export function useDarkMode() {
  const [theme, setTheme] = useState(() => {
    const stored = loadTheme();
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, toggle };
}
