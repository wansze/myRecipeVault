// Global state management for the popup

export const state = {
  view: "save",         // "save" | "list"
  bookmarks: {},
  currentPage: null,    // extracted recipe data for current tab
  loading: true,
  search: "",
  filterMade: false,
  notes: "",
  toastTimer: null,
};
