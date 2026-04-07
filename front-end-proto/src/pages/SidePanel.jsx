/*
 * Root side panel layout with memory/chat tab switching.
 */

import { useState } from "react";
import { useEffect } from "react";
import Header from "../components/Header";
import TabSwitcher from "../components/TabSwitcher";
import MemoryTab from "../components/MemoryTab";
import ChatTab from "../components/ChatTab";
import useMemory from "../hooks/useMemory";

const THEME_KEY = "sidepanel_theme";

export default function SidePanel() {
  const [activeTab, setActiveTab] = useState("memory");
  const [theme, setTheme] = useState("dark");
  const { memories, addMemory, deleteMemory, clearAll } = useMemory();

  useEffect(() => {
    const loadTheme = async () => {
      if (!chrome?.storage?.local) {
        return;
      }

      try {
        const data = await chrome.storage.local.get(THEME_KEY);
        const storedTheme = data?.[THEME_KEY];
        if (storedTheme === "dark" || storedTheme === "light") {
          setTheme(storedTheme);
        }
      } catch (error) {
        console.warn("[SIDE_PANEL] Failed to load theme:", error);
      }
    };

    loadTheme();
  }, []);

  const handleToggleTheme = async () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);

    if (!chrome?.storage?.local) {
      return;
    }

    try {
      await chrome.storage.local.set({ [THEME_KEY]: nextTheme });
    } catch (error) {
      console.warn("[SIDE_PANEL] Failed to persist theme:", error);
    }
  };

  return (
    <main className={`panel-shell theme-${theme} flex h-screen w-full flex-col bg-panelBg text-textMain`}>
      <Header savedCount={memories.length} theme={theme} onToggleTheme={handleToggleTheme} />
      <TabSwitcher activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="min-h-0 flex-1 px-3 pb-3 pt-2">
        {activeTab === "memory" ? (
          <MemoryTab memories={memories} onSave={addMemory} onDelete={deleteMemory} onClearAll={clearAll} />
        ) : (
          <ChatTab />
        )}
      </div>
    </main>
  );
}
