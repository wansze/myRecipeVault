// popup.js — Recipe Bookmark Extension

// ============================================================
// Storage helpers
// ============================================================
const store = {
  async getAll() {
    return new Promise((res) =>
      chrome.storage.local.get("bookmarks", (d) => res(d.bookmarks || {}))
    );
  },
  async save(bookmarks) {
    return new Promise((res) =>
      chrome.storage.local.set({ bookmarks }, res)
    );
  },
};

// ============================================================
// State
// ============================================================
let state = {
  view: "save",         // "save" | "list"
  bookmarks: {},
  currentPage: null,    // extracted recipe data for current tab
  loading: true,
  search: "",
  filterMade: false,
  notes: "",
  toastTimer: null,
};

// ============================================================
// DOM helpers
// ============================================================
const app = document.getElementById("app");

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith("on")) node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") node.className = v;
    else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
    else node.setAttribute(k, v);
  }
  for (const child of children) {
    if (child == null) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function showToast(msg) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  if (state.toastTimer) clearTimeout(state.toastTimer);
  const toast = el("div", { class: "toast" }, msg);
  document.body.appendChild(toast);
  state.toastTimer = setTimeout(() => toast.remove(), 2200);
}

// ============================================================
// Star Rating component
// ============================================================
function StarRating({ value, onRate, readonly = false }) {
  const container = el("div", { class: "stars" });
  for (let i = 1; i <= 5; i++) {
    const star = el("span", { class: "star" + (i <= value ? " filled" : "") }, "★");
    if (!readonly) {
      star.addEventListener("click", () => onRate(i));
      star.addEventListener("mouseenter", () => {
        container.querySelectorAll(".star").forEach((s, idx) => {
          s.classList.toggle("filled", idx < i);
        });
      });
      star.addEventListener("mouseleave", () => {
        container.querySelectorAll(".star").forEach((s, idx) => {
          s.classList.toggle("filled", idx < value);
        });
      });
    }
    container.appendChild(star);
  }
  return container;
}

// ============================================================
// Header
// ============================================================
function renderHeader() {
  const count = Object.keys(state.bookmarks).length;
  return el(
    "div", { class: "header" },
    el("div", { class: "header-logo" }, "recipe", el("span", {}, "mark")),
    el("div", { class: "header-tabs" },
      el("button", {
        class: "tab-btn" + (state.view === "save" ? " active" : ""),
        onClick: () => { state.view = "save"; render(); }
      }, "Save"),
      el("button", {
        class: "tab-btn" + (state.view === "list" ? " active" : ""),
        onClick: () => { state.view = "list"; render(); }
      },
        "Saved",
        count > 0 ? el("span", { class: "count-badge" }, String(count)) : null
      )
    )
  );
}

// ============================================================
// Save View
// ============================================================
function renderSaveView() {
  const wrapper = el("div", { class: "save-view" });
  const page = state.currentPage;

  if (state.loading) {
    wrapper.appendChild(el("div", { class: "loading" },
      el("div", { class: "spinner" }),
      "Reading page..."
    ));
    return wrapper;
  }

  if (!page || !page.title) {
    wrapper.appendChild(
      el("div", { class: "not-recipe-msg" },
        el("span", { class: "emoji" }, "🍳"),
        document.createTextNode("No recipe detected on this page."),
        el("br", {}),
        document.createTextNode("Browse to a recipe and click the extension to save it!")
      )
    );
    return wrapper;
  }

  const isBookmarked = !!state.bookmarks[page.url];

  // Preview card
  const card = el("div", { class: "recipe-card-preview" });
  if (page.image) {
    const img = el("img", { class: "thumb", src: page.image, alt: "" });
    img.onerror = () => img.replaceWith(el("div", { class: "thumb-placeholder" }, "🍽️"));
    card.appendChild(img);
  } else {
    card.appendChild(el("div", { class: "thumb-placeholder" }, "🍽️"));
  }
  const meta = el("div", { class: "recipe-meta" },
    el("div", { class: "title" }, page.title),
    el("div", { class: "source" }, page.source)
  );
  if (page.cookTime) {
    meta.appendChild(el("div", { class: "cook-time" }, "⏱ " + page.cookTime));
  }
  card.appendChild(meta);
  wrapper.appendChild(card);

  // Notes
  if (!isBookmarked) {
    const notesRow = el("div", { class: "notes-row" },
      el("label", {}, "Notes (optional)"),
    );
    const ta = el("textarea", { placeholder: "Any thoughts before saving…" });
    ta.value = state.notes;
    ta.addEventListener("input", (e) => { state.notes = e.target.value; });
    notesRow.appendChild(ta);
    wrapper.appendChild(notesRow);
  }

  // Save / Remove button
  const btn = el("button", {
    class: "save-btn " + (isBookmarked ? "saved" : "bookmark"),
    onClick: async () => {
      if (isBookmarked) {
        const updated = { ...state.bookmarks };
        delete updated[page.url];
        state.bookmarks = updated;
        await store.save(updated);
        showToast("Bookmark removed");
      } else {
        const bookmark = {
          url: page.url,
          title: page.title,
          source: page.source,
          image: page.image,
          cookTime: page.cookTime,
          description: page.description,
          notes: state.notes,
          made: false,
          rating: 0,
          savedAt: Date.now(),
        };
        const updated = { ...state.bookmarks, [page.url]: bookmark };
        state.bookmarks = updated;
        state.notes = "";
        await store.save(updated);
        showToast("Recipe bookmarked! 🎉");
      }
      render();
    }
  },
    isBookmarked ? "✓  Bookmarked — Click to Remove" : "🔖  Bookmark This Recipe"
  );
  wrapper.appendChild(btn);

  return wrapper;
}

// ============================================================
// Export / Import
// ============================================================
function exportBookmarks() {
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

function importBookmarks() {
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
      render();
    } catch {
      showToast("⚠️ Couldn't read file");
    }
  });
  input.click();
}

// ============================================================
// Bookmarks List View
// ============================================================
function renderListView() {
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
      render();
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
    el("button", { class: "io-btn", onClick: exportBookmarks }, "⬆ Export"),
    el("button", { class: "io-btn", onClick: importBookmarks }, "⬇ Import"),
  );
  wrapper.appendChild(footer);

  return wrapper;
}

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
      render();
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
        render();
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
      render();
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

// ============================================================
// Main render
// ============================================================
function render() {
  app.innerHTML = "";
  app.appendChild(renderHeader());
  if (state.view === "save") {
    app.appendChild(renderSaveView());
  } else {
    app.appendChild(renderListView());
  }
}

// ============================================================
// Init
// ============================================================
async function init() {
  state.bookmarks = await store.getAll();

  // Get current tab and try to extract recipe data
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) {
      // Check if we already have this bookmarked
      if (state.bookmarks[tab.url]) {
        // Reuse stored data so the card shows even without content script
        state.currentPage = state.bookmarks[tab.url];
        state.loading = false;
        render();
        return;
      }

      // Try messaging the content script
      chrome.tabs.sendMessage(tab.id, { type: "GET_RECIPE_DATA" }, (response) => {
        if (chrome.runtime.lastError) {
          // Content script might not be injected yet (e.g. new tab, chrome:// pages)
          state.currentPage = null;
        } else {
          state.currentPage = response;
        }
        state.loading = false;
        render();
      });
    } else {
      state.loading = false;
      render();
    }
  } catch {
    state.loading = false;
    render();
  }

  render(); // Initial render while loading
}

init();
