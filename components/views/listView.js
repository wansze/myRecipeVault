// List View component for displaying saved bookmarks

import { el } from '../utils/domHelpers.js';
import { state } from '../utils/state.js';
import { store } from '../utils/storage.js';
import { showToast } from '../utils/domHelpers.js';
import { StarRating } from '../features/starRating.js';
import { exportBookmarks, importBookmarks } from '../features/importExport.js';

/**
 * Render the list view with all bookmarks
 * @param {function} onRender - Callback to trigger re-render
 * @returns {HTMLElement}
 */
export function renderListView(onRender) {
  const wrapper = el("div", { class: "list-view" });

  // Toolbar
  const toolbar = el("div", { class: "list-toolbar" });
  const searchInput = el("input", {
    class: "search-input",
    type: "text",
    placeholder: "Search recipes…",
  });
  searchInput.value = state.search;
  searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderList(listContainer);
  });

  const filterBtn = el("button", {
    class: "filter-made-btn" + (state.filterMade ? " active" : ""),
    onClick: () => {
      state.filterMade = !state.filterMade;
      onRender();
    }
  }, state.filterMade ? "✓ Made" : "Made only");

  toolbar.appendChild(searchInput);
  toolbar.appendChild(filterBtn);
  wrapper.appendChild(toolbar);

  const listContainer = el("div", { class: "bookmarks-list" });
  renderList(listContainer);
  wrapper.appendChild(listContainer);

  // Export / Import footer
  const footer = el("div", { class: "io-footer" },
    el("button", { class: "io-btn", onClick: () => exportBookmarks() }, "⬆ Export"),
    el("button", { class: "io-btn", onClick: () => importBookmarks(onRender) }, "⬇ Import"),
  );
  wrapper.appendChild(footer);

  return wrapper;
}

/**
 * Render the list of bookmarks in a container
 * @param {HTMLElement} container - Container to render list into
 */
function renderList(container) {
  container.innerHTML = "";

  let entries = Object.values(state.bookmarks).sort((a, b) => b.savedAt - a.savedAt);

  if (state.filterMade) entries = entries.filter((b) => b.made);
  if (state.search.trim()) {
    const q = state.search.toLowerCase();
    entries = entries.filter(
      (b) => b.title.toLowerCase().includes(q) || b.source.toLowerCase().includes(q)
    );
  }

  if (entries.length === 0) {
    container.appendChild(
      el("div", { class: "empty-state" },
        el("div", { class: "emoji" }, state.filterMade ? "👨‍🍳" : "📖"),
        el("p", {}, state.filterMade
          ? "No made recipes yet. Cook something and check it off!"
          : state.search
            ? "No recipes match your search."
            : "No bookmarks yet. Browse to a recipe and save it!")
      )
    );
    return;
  }

  for (const bm of entries) {
    container.appendChild(renderBookmarkItem(bm));
  }
}

/**
 * Render a single bookmark item
 * @param {object} bm - Bookmark object
 * @returns {HTMLElement}
 */
function renderBookmarkItem(bm) {
  const item = el("div", { class: "bm-item" + (bm.made ? " made" : "") });

  // Top row
  const top = el("div", { class: "bm-top" });

  if (bm.image) {
    const img = el("img", { class: "bm-thumb", src: bm.image, alt: "" });
    img.onerror = () => img.replaceWith(el("div", { class: "bm-thumb-placeholder" }, "🍽️"));
    top.appendChild(img);
  } else {
    top.appendChild(el("div", { class: "bm-thumb-placeholder" }, "🍽️"));
  }

  const info = el("div", { class: "bm-info" });
  const titleLink = el("a", { class: "bm-title", href: bm.url, target: "_blank" }, bm.title);
  info.appendChild(titleLink);
  info.appendChild(el("div", { class: "bm-source" }, bm.source + (bm.cookTime ? "  ·  ⏱ " + bm.cookTime : "")));
  top.appendChild(info);
  item.appendChild(top);

  // Actions row
  const actions = el("div", { class: "bm-actions" });
  const actionsLeft = el("div", { class: "bm-actions-left" });

  // Made button
  const madeBtn = el("button", {
    class: "made-btn" + (bm.made ? " checked" : ""),
    onClick: async () => {
      const updated = {
        ...state.bookmarks,
        [bm.url]: { ...bm, made: !bm.made }
      };
      state.bookmarks = updated;
      await store.save(updated);
      showToast(bm.made ? "Marked as not made" : "Nice cook! Marked as made 👨‍🍳");
      renderBookmarkItem(bm); // Update this item
      item.replaceWith(renderBookmarkItem({ ...bm, made: !bm.made }));
    }
  }, bm.made ? "✓ Made" : "Mark as made");
  actionsLeft.appendChild(madeBtn);

  // Stars
  actionsLeft.appendChild(
    StarRating({
      value: bm.rating,
      onRate: async (r) => {
        const newRating = bm.rating === r ? 0 : r; // toggle off if same star clicked
        const updated = {
          ...state.bookmarks,
          [bm.url]: { ...bm, rating: newRating }
        };
        state.bookmarks = updated;
        await store.save(updated);
        showToast(newRating ? `Rated ${newRating} star${newRating > 1 ? "s" : ""}` : "Rating removed");
        item.replaceWith(renderBookmarkItem({ ...bm, rating: newRating }));
      }
    })
  );

  actions.appendChild(actionsLeft);

  // Delete
  const delBtn = el("button", {
    class: "delete-btn",
    title: "Remove bookmark",
    onClick: async () => {
      const updated = { ...state.bookmarks };
      delete updated[bm.url];
      state.bookmarks = updated;
      await store.save(updated);
      showToast("Bookmark removed");
      item.remove();
    }
  }, "✕");
  actions.appendChild(delBtn);
  item.appendChild(actions);

  // Notes
  if (bm.notes) {
    item.appendChild(el("div", { class: "bm-notes" }, `"${bm.notes}"`));
  }

  return item;
}
