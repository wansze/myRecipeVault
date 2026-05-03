// Import and export functionality for recipe bookmarks

import { state } from '../utils/state.js';
import { store } from '../utils/storage.js';
import { showToast } from '../utils/domHelpers.js';

/**
 * Export bookmarks as a JSON file
 */
export function exportBookmarks() {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    bookmarks: state.bookmarks,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `recipemark-backup-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${Object.keys(state.bookmarks).length} recipes 💾`);
}

/**
 * Import bookmarks from a JSON file
 * @param {function} onSuccess - Callback when import completes
 */
export function importBookmarks(onSuccess) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      // Support both raw object and our versioned export format
      const incoming = data.version === 1 ? data.bookmarks : data;

      if (typeof incoming !== "object" || Array.isArray(incoming)) {
        showToast("⚠️ Invalid file format");
        return;
      }

      // Merge: imported entries win on conflict (same URL)
      const merged = { ...state.bookmarks, ...incoming };
      state.bookmarks = merged;
      await store.save(merged);

      const newCount = Object.keys(incoming).length;
      showToast(`Imported ${newCount} recipe${newCount !== 1 ? "s" : ""} ✅`);
      onSuccess();
    } catch {
      showToast("⚠️ Couldn't read file");
    }
  });
  input.click();
}
