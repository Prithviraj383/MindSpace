/*
 * Chat input for entering natural language questions.
 */

import { useState } from "react";
import PropTypes from "prop-types";

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

export default function ChatInput({ onSubmit, disabled }) {
  const [value, setValue] = useState("");

  /** Validates and submits non-empty text then clears input. */
  const handleSubmit = async (event) => {
    event.preventDefault();
    const question = value.trim();
    if (!question || disabled) {
      return;
    }

    await onSubmit(question);
    setValue("");
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-line bg-[#131313] p-2">
      <div className="flex items-end gap-2">
        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              handleSubmit(event);
            }
          }}
          rows={2}
          placeholder="Ask about your saved pages..."
          className="max-h-28 min-h-[44px] w-full resize-y rounded-lg border border-line bg-panelBg px-3 py-2 text-sm text-textMain outline-none transition duration-150 placeholder:text-textMuted focus:border-primary"
          disabled={disabled}
        />

        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="rounded-lg bg-primary p-2 text-white transition duration-150 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          aria-label="Send message"
        >
          <SendIcon />
        </button>
      </div>
    </form>
  );
}

ChatInput.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  disabled: PropTypes.bool
};

ChatInput.defaultProps = {
  disabled: false
};
