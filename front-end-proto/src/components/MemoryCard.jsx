/*
 * Memory card item for each saved webpage.
 */

import PropTypes from "prop-types";
import { useState } from "react";

function GlobeFallbackIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-textMuted" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18" />
      <path d="M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}

/** Formats ISO timestamp into user-friendly local datetime string. */
function formatTimestamp(timestamp) {
  if (!timestamp) return "Unknown time";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "Unknown time";

  return date.toLocaleString(undefined, {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

/** Opens memory URL in a new browser tab. */
function openUrl(url) {
  if (!url) return;

  if (typeof chrome !== "undefined" && chrome.tabs?.create) {
    chrome.tabs.create({ url });
    return;
  }

  window.open(url, "_blank", "noopener,noreferrer");
}

export default function MemoryCard({ title, url, platform, favicon_url: faviconUrl, timestamp, onDelete }) {
  const platformLabel = String(platform || "web").toUpperCase();
  const [iconFailed, setIconFailed] = useState(false);

  return (
    <article
      className="group cursor-pointer rounded-xl border border-line bg-elevated p-3 transition-all duration-150 hover:bg-[#2c2c2c]"
      onClick={() => openUrl(url)}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0 rounded-md bg-[#111111] p-1.5 ring-1 ring-line">
          {faviconUrl && !iconFailed ? (
            <img
              src={faviconUrl}
              alt="favicon"
              className="h-5 w-5 rounded"
              onError={(event) => {
                event.preventDefault();
                setIconFailed(true);
              }}
            />
          ) : null}
          <span style={{ display: faviconUrl && !iconFailed ? "none" : "block" }}>
            <GlobeFallbackIcon />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-textMain">{title || "Untitled Page"}</h3>
          <p className="truncate text-xs text-textMuted">{url || "No URL"}</p>
          <p className="mt-1 text-xs text-textMuted">{formatTimestamp(timestamp)}</p>
          <span className="mt-1 inline-flex rounded-md bg-secondary/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-secondary">
            {platformLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete();
          }}
          className="rounded px-1 text-textMuted transition duration-150 hover:bg-[#1b1b1b] hover:text-danger"
          aria-label="Delete memory"
        >
          ×
        </button>
      </div>
    </article>
  );
}

MemoryCard.propTypes = {
  title: PropTypes.string,
  url: PropTypes.string,
  platform: PropTypes.string,
  favicon_url: PropTypes.string,
  timestamp: PropTypes.string,
  onDelete: PropTypes.func.isRequired
};
