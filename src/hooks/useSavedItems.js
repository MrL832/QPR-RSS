// ---------------------------------------------------------------------------
// useSavedItems — bookmarks persisted in localStorage
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useState } from 'react';
import { loadSaved, saveSaved } from '../lib/storage';

export function useSavedItems() {
  const [saved, setSaved] = useState(() => loadSaved());

  useEffect(() => {
    saveSaved(saved);
  }, [saved]);

  const isSaved = useCallback((id) => saved.some((s) => s.id === id), [saved]);

  const toggleSave = useCallback((item) => {
    setSaved((prev) =>
      prev.some((s) => s.id === item.id) ? prev.filter((s) => s.id !== item.id) : [item, ...prev]
    );
  }, []);

  const clearSaved = useCallback(() => setSaved([]), []);

  return { saved, isSaved, toggleSave, clearSaved };
}
