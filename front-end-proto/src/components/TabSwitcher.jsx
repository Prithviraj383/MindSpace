/*
 * Tab switcher for Memory and Chat views.
 */

import PropTypes from "prop-types";

export default function TabSwitcher({ activeTab, onTabChange }) {
  const tabs = [
    { key: "memory", label: "Memory" },
    { key: "chat", label: "Chat" }
  ];

  return (
    <div className="px-3 pt-3">
      <div className="grid grid-cols-2 rounded-xl border border-line bg-[#131313] p-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onTabChange(tab.key)}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? "bg-primary text-white shadow-[0_0_0_1px_rgba(139,92,246,0.35)]"
                  : "text-textMuted hover:bg-elevated hover:text-textMain"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

TabSwitcher.propTypes = {
  activeTab: PropTypes.oneOf(["memory", "chat"]).isRequired,
  onTabChange: PropTypes.func.isRequired
};
