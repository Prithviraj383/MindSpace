/*
 * Content script for AI Digital Memory.
 * Extracts clean page text with Readability fallback behavior and streams capture payloads to background.
 */

import { Readability } from "@mozilla/readability";

const MAX_TEXT_LENGTH = 50000;
let latestSnapshot = null;
let updateTimer = null;

/** Detects platform label from URL for memory metadata. */
function detectPlatform(url) {
  const lower = String(url || "").toLowerCase();
  if (lower.includes("linkedin")) return "linkedin";
  if (lower.includes("leetcode")) return "leetcode";
  if (lower.includes("wikipedia")) return "wikipedia";
  if (lower.includes("youtube")) return "youtube";
  if (lower.includes("github")) return "github";
  if (lower.includes("medium")) return "medium";
  return "web";
}

/** Normalizes extracted text by trimming and collapsing noisy whitespace. */
function cleanText(value) {
  return String(value || "")
    .replace(/\r/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/** Removes script/style tags from cloned document before extraction. */
function stripScriptsAndStyles(doc) {
  const blocked = doc.querySelectorAll("script, style, noscript, iframe");
  blocked.forEach((node) => node.remove());
}

/** Runs Readability and falls back to body text if parsing returns null or empty. */
function extractReadableText() {
  if (!document.body) {
    return "";
  }

  try {
    const clone = document.cloneNode(true);
    stripScriptsAndStyles(clone);
    const article = new Readability(clone).parse();
    const text = cleanText(article?.textContent || "");
    if (text) {
      return text;
    }
  } catch (_error) {
    // Falls back to body extraction below.
  }

  return cleanText(document.body.innerText || "");
}

/** Returns best effort favicon URL from page metadata. */
function getFaviconUrl() {
  const iconElement =
    document.querySelector("link[rel='icon']") ||
    document.querySelector("link[rel='shortcut icon']") ||
    document.querySelector("link[rel*='icon']");
  return iconElement?.href || "";
}

/** Builds normalized payload consumed by backend ingest endpoint. */
function buildCapturePayload() {
  const text = extractReadableText();
  const truncated = text.slice(0, MAX_TEXT_LENGTH);

  return {
    title: document.title || "Untitled Page",
    url: window.location.href,
    platform: detectPlatform(window.location.href),
    favicon_url: getFaviconUrl(),
    content_preview: truncated.slice(0, 500),
    full_text: truncated,
    timestamp: new Date().toISOString()
  };
}

/** Caches latest capture data so page is immediately available without refresh. */
function refreshSnapshot() {
  latestSnapshot = buildCapturePayload();
}

/** Debounced update to avoid excessive work on dynamic pages. */
function scheduleSnapshotRefresh() {
  if (updateTimer) {
    clearTimeout(updateTimer);
  }
  updateTimer = setTimeout(() => {
    refreshSnapshot();
  }, 250);
}

/** Emits captured payload to background for ingest. */
function sendCaptureToBackground(requestId) {
  const payload = latestSnapshot || buildCapturePayload();
  chrome.runtime.sendMessage({
    type: "PAGE_CONTENT_CAPTURED",
    requestId,
    payload
  });
  return payload;
}

// Register listener at top-level so capture requests are handled immediately.
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "CAPTURE_PAGE") {
    return false;
  }

  try {
    if (!document.body) {
      const emptyPayload = {
        title: document.title || "Untitled Page",
        url: window.location.href,
        platform: detectPlatform(window.location.href),
        favicon_url: getFaviconUrl(),
        content_preview: "",
        full_text: "",
        timestamp: new Date().toISOString()
      };
      chrome.runtime.sendMessage({
        type: "PAGE_CONTENT_CAPTURED",
        requestId: message.requestId,
        payload: emptyPayload
      });
      sendResponse({ success: true, payload: emptyPayload });
      return true;
    }

    const payload = sendCaptureToBackground(message.requestId);
    sendResponse({ success: true, payload });
  } catch (error) {
    sendResponse({ success: false, error: String(error?.message || error) });
  }

  return true;
});

// Immediate content availability for tabs that were already open.
refreshSnapshot();

// Keep snapshot fresh as page content mutates.
const observer = new MutationObserver(() => {
  scheduleSnapshotRefresh();
});

if (document.documentElement) {
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true
  });
}