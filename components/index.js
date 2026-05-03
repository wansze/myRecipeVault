// Main entry point for the popup - orchestrates rendering and initialization

import { state } from './utils/state.js';
import { store } from './utils/storage.js';
import { renderHeader } from './views/header.js';
import { renderSaveView } from './views/saveView.js';
import { renderListView } from './views/listView.js';

const app = document.getElementById("app");

/**
 * Main render function - updates the entire popup UI
 */
function render() {
  app.innerHTML = "";
  app.appendChild(renderHeader(render));
  if (state.view === "save") {
    app.appendChild(renderSaveView(render));
  } else {
    app.appendChild(renderListView(render));
  }
}

/**
 * Initialize the popup - load data and render
 */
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

// Start the popup
init();
