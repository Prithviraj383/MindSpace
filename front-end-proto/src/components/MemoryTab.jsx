/*
 * Memory tab for saving current page and managing local memory cards.
 */

import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import MemoryCard from "./MemoryCard";
import { deleteMemoryFromBackend } from "../utils/api";

/** Sends save request to background worker and resolves with ingest status. */
function requestSaveFromBackground() {
  return new Promise((resolve, reject) => {
    if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
      reject(new Error("Chrome runtime API is unavailable"));
      return;
    }

    chrome.runtime.sendMessage({ type: "SAVE_PAGE_REQUEST" }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response || { status: "error", message: "No response from background" });
    });
  });
}

export default function MemoryTab({ memories, onSave, onDelete, onClearAll }) {
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const timeoutRef = useRef(null);
  const activeRequestIdRef = useRef(null);
  const completionTimeoutRef = useRef(null);

  /** Shows transient status text for 2 seconds then clears it. */
  const setTemporaryStatus = (message) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setStatusMessage(message);
    timeoutRef.current = window.setTimeout(() => setStatusMessage(""), 2000);
  };

  /** Handles Save Page button flow through background capture+ingest pipeline. */
  const handleSavePage = async () => {
    setIsSaving(true);

    try {
      const result = await requestSaveFromBackground();
      if (result.status === "started" && result.request_id) {
        activeRequestIdRef.current = result.request_id;
        setTemporaryStatus("Saving...");
        if (completionTimeoutRef.current) {
          clearTimeout(completionTimeoutRef.current);
        }
        completionTimeoutRef.current = window.setTimeout(() => {
          if (activeRequestIdRef.current === result.request_id) {
            activeRequestIdRef.current = null;
            setIsSaving(false);
            setTemporaryStatus("Timed out while saving page");
          }
        }, 45000);
      } else {
        setTemporaryStatus(result.message || "Failed");
        setIsSaving(false);
      }
    } catch (error) {
      setTemporaryStatus(error?.message || "Failed");
      console.error("[MEMORY_TAB] Save failed:", error);
      setIsSaving(false);
    }
  };

  /** Deletes a single memory both from backend and local extension storage. */
  const handleDelete = async (memory) => {
    try {
      await deleteMemoryFromBackend(memory.url);
    } catch (error) {
      console.warn("[MEMORY_TAB] Backend delete failed:", error);
    }

    await onDelete(memory.id);
  };

  /** Clears all memories from backend by URL and then clears local storage. */
  const handleClearAll = async () => {
    const deletions = memories.map((memory) => deleteMemoryFromBackend(memory.url));
    await Promise.allSettled(deletions);
    await onClearAll();
  };

  useEffect(() => {
    /** Receives late capture completion updates if side panel mounted slowly. */
    const listener = (message) => {
      if (message?.type !== "CAPTURE_RESULT") {
        return;
      }

      const payload = message.payload || {};

      if (activeRequestIdRef.current && payload.request_id && payload.request_id !== activeRequestIdRef.current) {
        return;
      }

      if (payload.status === "success") {
        if (completionTimeoutRef.current) {
          clearTimeout(completionTimeoutRef.current);
        }
        if (payload.page) {
          onSave(payload.page);
        }
        setTemporaryStatus("✓ Saved!");
        setIsSaving(false);
        activeRequestIdRef.current = null;
      } else if (payload.status === "duplicate") {
        if (completionTimeoutRef.current) {
          clearTimeout(completionTimeoutRef.current);
        }
        if (payload.page) {
          onSave(payload.page);
        }
        setTemporaryStatus("Already saved");
        setIsSaving(false);
        activeRequestIdRef.current = null;
      } else if (payload.status === "error") {
        if (completionTimeoutRef.current) {
          clearTimeout(completionTimeoutRef.current);
        }
        setTemporaryStatus(payload.message || "Failed");
        setIsSaving(false);
        activeRequestIdRef.current = null;
      }
    };

    chrome.runtime?.onMessage?.addListener(listener);
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (completionTimeoutRef.current) {
        clearTimeout(completionTimeoutRef.current);
      }
      chrome.runtime?.onMessage?.removeListener(listener);
    };
  }, [onSave]);

  return (
    <section className="flex h-full flex-col">
      <button
        type="button"
        onClick={handleSavePage}
        disabled={isSaving}
        className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-65"
      >
        {isSaving ? "Saving..." : "Save Page to Memory"}
      </button>

      <p className="min-h-6 pt-2 text-xs text-textMuted">{statusMessage}</p>

      <div className="mb-2 mt-1 flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-textMuted">SAVED MEMORIES</h2>
        <button
          type="button"
          onClick={handleClearAll}
          disabled={memories.length === 0}
          className="text-xs font-medium text-textMuted transition duration-150 hover:text-danger disabled:cursor-not-allowed disabled:opacity-40"
        >
          Clear All
        </button>
      </div>

      <div className="scrollbar-dark flex-1 space-y-2 overflow-y-auto pr-1">
        {memories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-[#121212] p-5 text-center text-sm text-textMuted">
            No memories saved yet. Click "Save Page to Memory" to store useful pages.
          </div>
        ) : (
          memories.map((memory) => (
            <MemoryCard
              key={memory.id}
              title={memory.title}
              url={memory.url}
              platform={memory.platform}
              favicon_url={memory.favicon_url}
              timestamp={memory.timestamp}
              onDelete={() => handleDelete(memory)}
            />
          ))
        )}
      </div>
    </section>
  );
}

MemoryTab.propTypes = {
  memories: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      title: PropTypes.string,
      url: PropTypes.string,
      platform: PropTypes.string,
      favicon_url: PropTypes.string,
      timestamp: PropTypes.string
    })
  ).isRequired,
  onSave: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onClearAll: PropTypes.func.isRequired
};
