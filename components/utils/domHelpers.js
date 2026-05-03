// DOM utility functions for creating elements and showing notifications

import { state } from './state.js';

/**
 * Create a DOM element with attributes and children
 * @param {string} tag - HTML tag name
 * @param {object} attrs - Attributes (supports onClick, class, style)
 * @param {...*} children - Child nodes or text content
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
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

/**
 * Display a temporary toast notification
 * @param {string} msg - Message to display
 */
export function showToast(msg) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  if (state.toastTimer) clearTimeout(state.toastTimer);
  const toast = el("div", { class: "toast" }, msg);
  document.body.appendChild(toast);
  state.toastTimer = setTimeout(() => toast.remove(), 2200);
}
