// Header component with navigation tabs

import { el } from '../utils/domHelpers.js';
import { state } from '../utils/state.js';

/**
 * Render the header with logo and navigation tabs
 * @param {function} onRender - Callback to trigger re-render
 * @returns {HTMLElement}
 */
export function renderHeader(onRender) {
  const count = Object.keys(state.bookmarks).length;
  return el(
    "div", { class: "header" },
    el("div", { class: "header-logo" }, "MyRecipe", el("span", {}, "Vault")),
    el("div", { class: "header-tabs" },
      el("button", {
        class: "tab-btn" + (state.view === "save" ? " active" : ""),
        onClick: () => { state.view = "save"; onRender(); }
      }, "Save"),
      el("button", {
        class: "tab-btn" + (state.view === "list" ? " active" : ""),
        onClick: () => { state.view = "list"; onRender(); }
      },
        "Saved",
        count > 0 ? el("span", { class: "count-badge" }, String(count)) : null
      )
    )
  );
}
