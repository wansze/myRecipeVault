// Storage helpers for managing recipe bookmarks in Chrome local storage

export const store = {
  async getAll() {
    return new Promise((res, rej) =>
      chrome.storage.local.get("bookmarks", (d) => {
        if (chrome.runtime.lastError) {
          rej(chrome.runtime.lastError);
        } else {
          res(d.bookmarks || {});
        }
      })
    );
  },
  async save(bookmarks) {
    return new Promise((res, rej) =>
      chrome.storage.local.set({ bookmarks }, () => {
        if (chrome.runtime.lastError) {
          rej(chrome.runtime.lastError);
        } else {
          res();
        }
      })
    );
  },
};
