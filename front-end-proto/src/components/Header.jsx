/*
 * Header component for title and saved memory count.
 */

import PropTypes from "prop-types";

function BrainIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-primary" fill="none" stroke="currentColor" strokeWidth="1.7">
      <path d="M9 7a3 3 0 0 1 6 0v10a3 3 0 0 1-6 0Z" />
      <path d="M9 9a2.5 2.5 0 0 0-2.5 2.5v2A2.5 2.5 0 0 0 9 16" />
      <path d="M15 9a2.5 2.5 0 0 1 2.5 2.5v2A2.5 2.5 0 0 1 15 16" />
      <path d="M9 11H7.75A2.75 2.75 0 0 1 5 8.25 2.75 2.75 0 0 1 7.75 5.5H9" />
      <path d="M15 11h1.25A2.75 2.75 0 0 0 19 8.25 2.75 2.75 0 0 0 16.25 5.5H15" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z" />
    </svg>
  );
}

export default function Header({ savedCount, theme, onToggleTheme }) {
  return (
    <header className="rounded-b-2xl border-b border-line bg-[#141414] px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-primary/15 p-1.5 ring-1 ring-primary/40">
            <BrainIcon />
          </span>
          <div>
            <h1 className="text-sm font-semibold text-textMain">MindSpace</h1>
            <p className="text-[11px] text-textMuted">Personal recall assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-full bg-elevated p-1.5 text-textMuted ring-1 ring-line transition duration-150 hover:text-textMain"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>

          <span className="rounded-full bg-primary/20 px-2.5 py-1 text-xs font-semibold text-primary ring-1 ring-primary/35">
            {savedCount} saved
          </span>
        </div>
      </div>
    </header>
  );
}

Header.propTypes = {
  savedCount: PropTypes.number.isRequired,
  theme: PropTypes.oneOf(["dark", "light"]).isRequired,
  onToggleTheme: PropTypes.func.isRequired
};
