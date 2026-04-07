/*
 * Memory state hook backed by chrome.storage.local.
 * Stores only essential fields to stay within extension storage quota.
 */

import { useCallback, useEffect, useState } from "react";

const MEMORY_KEY = "memories";

/** Returns chrome local storage API when available. */
function getStorage() {
  return chrome?.storage?.local || null;
}

/** Creates a fallback unique id when no id is supplied. */
function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `mem_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

/** Normalizes page payload into minimal display object for extension storage. */
function toMemoryRecord(pageData = {}) {
  return {
    id: pageData.id || createId(),
    title: pageData.title || "Untitled Page",
    url: pageData.url || "",
    platform: pageData.platform || "web",
    favicon_url: pageData.favicon_url || "",
    timestamp: pageData.timestamp || new Date().toISOString(),
    content_preview: pageData.content_preview || ""
  };
}

/** Inserts or updates record by URL, then returns newest-first list. */
function upsertByUrl(records, newRecord) {
  const normalized = toMemoryRecord(newRecord);
  const next = records.filter((item) => item.url !== normalized.url);
  return [normalized, ...next];
}

export default function useMemory() {
  const [memories, setMemories] = useState([]);

  /** Loads memory list from extension storage into state. */
  const loadMemories = useCallback(async () => {
    const storage = getStorage();
    if (!storage) {
      return;
    }

    try {
      const data = await storage.get(MEMORY_KEY);
      const list = Array.isArray(data[MEMORY_KEY]) ? data[MEMORY_KEY] : [];
      setMemories(list);
    } catch (error) {
      console.error("[MEMORY_HOOK] Failed to load memories:", error);
    }
  }, []);

  /** Adds one memory and persists updated list. */
  const addMemory = useCallback(async (pageData) => {
    const storage = getStorage();
    if (!storage) {
      return null;
    }

    try {
      const data = await storage.get(MEMORY_KEY);
      const current = Array.isArray(data[MEMORY_KEY]) ? data[MEMORY_KEY] : [];
      const next = upsertByUrl(current, pageData);
      await storage.set({ [MEMORY_KEY]: next });
      setMemories(next);
      return next[0];
    } catch (error) {
      console.error("[MEMORY_HOOK] Failed to add memory:", error);
      return null;
    }
  }, []);

  /** Deletes one memory by id and persists updated list. */
  const deleteMemory = useCallback(async (id) => {
    const storage = getStorage();
    if (!storage) {
      return;
    }

    try {
      const data = await storage.get(MEMORY_KEY);
      const current = Array.isArray(data[MEMORY_KEY]) ? data[MEMORY_KEY] : [];
      const next = current.filter((item) => item.id !== id);
      await storage.set({ [MEMORY_KEY]: next });
      setMemories(next);
    } catch (error) {
      console.error("[MEMORY_HOOK] Failed to delete memory:", error);
    }
  }, []);

  /** Clears all memories from storage and local state. */
  const clearAll = useCallback(async () => {
    const storage = getStorage();
    if (!storage) {
      return;
    }

    try {
      await storage.set({ [MEMORY_KEY]: [] });
      setMemories([]);
    } catch (error) {
      console.error("[MEMORY_HOOK] Failed to clear memories:", error);
    }
  }, []);

  useEffect(() => {
    loadMemories();

    const listener = (changes, areaName) => {
      if (areaName !== "local" || !changes[MEMORY_KEY]) {
        return;
      }
      setMemories(Array.isArray(changes[MEMORY_KEY].newValue) ? changes[MEMORY_KEY].newValue : []);
    };

    chrome?.storage?.onChanged?.addListener(listener);
    return () => {
      chrome?.storage?.onChanged?.removeListener(listener);
    };
  }, [loadMemories]);

  return { memories, addMemory, deleteMemory, clearAll };
}
