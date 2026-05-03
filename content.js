// content.js — Extracts recipe data from the current page

function extractRecipeData() {
  const data = {
    title: "",
    url: window.location.href,
    image: "",
    description: "",
    cookTime: "",
    source: window.location.hostname.replace("www.", ""),
  };

  // --- Title ---
  // Try JSON-LD schema first (most reliable)
  const jsonLds = document.querySelectorAll('script[type="application/ld+json"]');
  for (const el of jsonLds) {
    try {
      const json = JSON.parse(el.textContent);
      const schemas = Array.isArray(json) ? json : [json, ...(json["@graph"] || [])];
      for (const schema of schemas) {
        if (schema["@type"] === "Recipe") {
          data.title = schema.name || data.title;
          data.description = schema.description || data.description;
          data.image =
            (Array.isArray(schema.image) ? schema.image[0] : schema.image?.url || schema.image) ||
            data.image;
          data.cookTime =
            schema.totalTime || schema.cookTime || schema.prepTime || data.cookTime;
          if (data.cookTime) {
            // Convert ISO 8601 duration (PT45M) to human readable
            data.cookTime = data.cookTime.replace("PT", "").replace("H", "h ").replace("M", "m").trim();
          }
          break;
        }
      }
    } catch {}
  }

  // Fallback: Open Graph / meta
  if (!data.title) {
    data.title =
      document.querySelector('meta[property="og:title"]')?.content ||
      document.querySelector('meta[name="twitter:title"]')?.content ||
      document.title ||
      "";
  }
  if (!data.image) {
    data.image =
      document.querySelector('meta[property="og:image"]')?.content ||
      document.querySelector('meta[name="twitter:image"]')?.content ||
      "";
  }
  if (!data.description) {
    data.description =
      document.querySelector('meta[property="og:description"]')?.content ||
      document.querySelector('meta[name="description"]')?.content ||
      "";
  }

  // Clean up title (remove site name suffix like " | RecipeSite")
  data.title = data.title.split("|")[0].split("–")[0].split("-")[0].trim();
  // Truncate description
  if (data.description.length > 120) {
    data.description = data.description.slice(0, 117) + "...";
  }

  return data;
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "GET_RECIPE_DATA") {
    sendResponse(extractRecipeData());
  }
});
