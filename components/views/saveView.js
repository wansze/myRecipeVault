// Save View component for bookmarking recipes from current page

import { el } from '../utils/domHelpers.js';
import { state } from '../utils/state.js';
import { store } from '../utils/storage.js';
import { showToast } from '../utils/domHelpers.js';

/**
 * Render the save view for the current page's recipe
 * @param {function} onRender - Callback to trigger re-render
 * @returns {HTMLElement}
 */
export function renderSaveView(onRender) {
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
  // Validate image URLs (must be http/https, not data: or malicious protocols)
  const isValidImageUrl = (url) => {
    if (!url) return false;
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  };
  
  if (page.image && isValidImageUrl(page.image)) {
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
      onRender();
    }
  },
    isBookmarked ? "✓  Bookmarked — Click to Remove" : "🔖  Bookmark This Recipe"
  );
  wrapper.appendChild(btn);

  return wrapper;
}
