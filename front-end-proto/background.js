/*
 * Background service worker for AI Digital Memory.
 * Handles side panel setup, capture orchestration, backend ingest, and reliable messaging.
 */

const INGEST_URL = "http://localhost:8000/ingest";
const SIDEPANEL_NOTIFICATION_RETRIES = 4;

/** Injects content script into all currently open HTTP(S) tabs on lifecycle events. */
async function injectContentScriptIntoExistingTabs() {
  try {
    const tabs = await chrome.tabs.query({});
    const injectableTabs = tabs.filter((tab) => {
      const url = String(tab.url || "");
      return tab.id && (url.startsWith("http://") || url.startsWith("https://"));
    });

    for (const tab of injectableTabs) {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content.js"]
        });
      } catch (_error) {
        // Ignore pages where script injection is not allowed.
      }
    }
  } catch (error) {
    console.warn("[BACKGROUND] Initial content script injection failed:", error);
  }
}

/** Configures side panel behavior so extension icon opens the panel. */
async function configureSidePanelBehavior() {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (error) {
    console.warn("[BACKGROUND] Failed to configure side panel behavior:", error);
  }
}

/** Opens and enables side panel for a given tab if possible. */
async function openSidePanelForTab(tab) {
  if (!tab?.id) {
    return;
  }

  await chrome.sidePanel.setOptions({
    tabId: tab.id,
    path: "sidepanel.html",
    enabled: true
  });
  await chrome.sidePanel.open({ tabId: tab.id });
}

/** Creates a stable request identifier for async capture flows. */
function createRequestId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

/** Returns active tab in current window. */
async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

/** Sends a message to content script and injects script if receiver is missing. */
async function sendCaptureMessageWithRetry(tabId, requestId) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "CAPTURE_PAGE", requestId });
    return;
  } catch (error) {
    const message = String(error?.message || "");
    if (!message.includes("Receiving end does not exist")) {
      throw error;
    }
  }

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["content.js"]
  });

  await new Promise((resolve) => setTimeout(resolve, 300));
  await chrome.tabs.sendMessage(tabId, { type: "CAPTURE_PAGE", requestId });
}

/** Sends capture updates to side panel with retry to handle slow React mount timing. */
async function notifySidePanelWithRetry(payload, attempt = 0) {
  try {
    await chrome.runtime.sendMessage({ type: "CAPTURE_RESULT", payload });
  } catch (error) {
    const message = String(error?.message || "");
    if (attempt >= SIDEPANEL_NOTIFICATION_RETRIES || !message.includes("Receiving end does not exist")) {
      return;
    }
    setTimeout(() => {
      notifySidePanelWithRetry(payload, attempt + 1);
    }, 250);
  }
}

/** Posts captured page payload to backend ingest endpoint. */
async function ingestPage(pageData) {
  try {
    const response = await fetch(INGEST_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(pageData)
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Ingest failed (${response.status}): ${body}`);
    }

    return response.json();
  } catch (error) {
    const message = String(error?.message || error);
    if (message.includes("Failed to fetch") || message.includes("NetworkError") || message.includes("fetch")) {
      throw new Error(`Backend unavailable at ${INGEST_URL}. Start the FastAPI server first.`);
    }
    throw error;
  }
}

/** Starts a capture request on a specific tab and keeps request state for async response. */
async function startCaptureForTab(tabId) {
  const requestId = createRequestId();

  await sendCaptureMessageWithRetry(tabId, requestId);
  return requestId;
}

chrome.runtime.onInstalled.addListener(() => {
  configureSidePanelBehavior();
  injectContentScriptIntoExistingTabs();
});

chrome.runtime.onStartup.addListener(() => {
  configureSidePanelBehavior();
  injectContentScriptIntoExistingTabs();
});

chrome.action.onClicked.addListener(async (tab) => {
  try {
    await openSidePanelForTab(tab);
  } catch (error) {
    console.error("[BACKGROUND] Failed to open side panel:", error);
  }

  if (!tab?.id) {
    return;
  }

  try {
    await startCaptureForTab(tab.id);
  } catch (error) {
    console.error("[BACKGROUND] Auto capture failed:", error);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "SAVE_PAGE_REQUEST") {
    (async () => {
      try {
        const activeTab = await getActiveTab();
        if (!activeTab?.id) {
          sendResponse({ status: "error", message: "No active tab available" });
          return;
        }

        const requestId = await startCaptureForTab(activeTab.id);
        sendResponse({
          status: "started",
          request_id: requestId,
          message: "Capture started"
        });
      } catch (error) {
        console.error("[BACKGROUND] Failed to start capture request:", error);
        sendResponse({ status: "error", message: String(error?.message || error) });
      }
    })();

    return true;
  }

  if (message?.type === "PAGE_CONTENT_CAPTURED") {
    (async () => {
      const requestId = message.requestId || null;
      const pageData = message.payload;

      if (!pageData || !pageData.url) {
        const errorPayload = { status: "error", message: "Invalid page payload" };
        notifySidePanelWithRetry(errorPayload);
        sendResponse(errorPayload);
        return;
      }

      try {
        const backend = await ingestPage(pageData);
        const resultPayload = {
          request_id: requestId,
          status: backend?.status || "success",
          message: backend?.message || "Saved successfully",
          chunks_stored: backend?.chunks_stored || 0,
          page: {
            title: pageData.title,
            url: pageData.url,
            platform: pageData.platform,
            favicon_url: pageData.favicon_url,
            timestamp: pageData.timestamp,
            content_preview: pageData.content_preview
          }
        };

        if (resultPayload.status === "duplicate") {
          console.info("[BACKGROUND] Duplicate memory ignored:", pageData.url);
        } else {
          console.info("[BACKGROUND] Saved memory:", pageData.url);
        }

        notifySidePanelWithRetry(resultPayload);
        sendResponse(resultPayload);
      } catch (error) {
        console.error("[BACKGROUND] Ingest pipeline error:", error);
        const errorPayload = {
          request_id: requestId,
          status: "error",
          message: String(error?.message || error)
        };

        notifySidePanelWithRetry(errorPayload);
        sendResponse(errorPayload);
      }
    })();

    return true;
  }

  return false;
});