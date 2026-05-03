# 🔖 Recipe Bookmark — Chrome Extension

Save recipes as you browse. Track what you've made. Rate your favourites.

---

## Installation (Developer Mode)

Since this extension isn't on the Chrome Web Store, load it manually:

1. **Unzip** this folder somewhere on your computer (e.g. `~/recipe-bookmarks-extension`)
2. Open Chrome and go to: `chrome://extensions`
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **"Load unpacked"**
5. Select the `recipe-bookmarks-extension` folder
6. The 🔖 icon will appear in your Chrome toolbar

> **Tip:** Pin it by clicking the puzzle piece (Extensions) icon → pin Recipe Bookmark

---

## How to Use

### Saving a recipe
1. Browse to any recipe page (AllRecipes, BBC Good Food, NYT Cooking, etc.)
2. Click the **RecipeMark** extension icon
3. Optionally add a note
4. Click **"Bookmark This Recipe"**

### Managing bookmarks
- Click the **Saved** tab to see all your bookmarks
- **Mark as made** — tick off recipes you've cooked
- **Star rating** — rate from 1–5 stars (click same star to remove)
- **Search** — filter by recipe name or site
- **Made only** — filter to just recipes you've cooked
- **✕** — remove a bookmark

---

## Features
- 🔖 One-click bookmarking from any recipe page
- 🖼️ Auto-extracts title, image, cook time & source
- 📝 Optional notes when saving
- ✅ "Mark as made" checkbox
- ⭐ 1–5 star rating
- 🔍 Search & filter your saved recipes
- 💾 Stored locally in your browser — no account needed

---

## Supported Sites
Works on any site using standard recipe schema (JSON-LD), including:
- AllRecipes, BBC Good Food, Delish, Epicurious
- NYT Cooking, Food Network, Serious Eats
- Most modern food blogs

Falls back to Open Graph metadata on unsupported sites.
