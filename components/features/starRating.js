// Star Rating component for rating recipes

import { el } from '../utils/domHelpers.js';

/**
 * Render an interactive star rating component
 * @param {object} props - Component props
 * @param {number} props.value - Current rating (0-5)
 * @param {function} props.onRate - Callback when a star is clicked
 * @param {boolean} props.readonly - If true, stars are not interactive
 * @returns {HTMLElement}
 */
export function StarRating({ value, onRate, readonly = false }) {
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
