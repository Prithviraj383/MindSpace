/*
 * Chat message bubble with lightweight markdown-like bold and line break support.
 */

import PropTypes from "prop-types";

/** Converts **bold** tokens into styled spans while preserving plain text segments. */
function renderInlineBold(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={`b_${index}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={`t_${index}`}>{part}</span>;
  });
}

/** Renders multi-line text while applying inline bold parser for each line. */
function renderContent(content) {
  const lines = String(content || "").split("\n");
  return lines.map((line, lineIndex) => (
    <span key={`l_${lineIndex}`}>
      {renderInlineBold(line)}
      {lineIndex < lines.length - 1 ? <br /> : null}
    </span>
  ));
}

export default function ChatMessage({ role, content }) {
  const isUser = role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[86%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
          isUser ? "bg-primary text-white" : "border border-line bg-elevated text-textMain"
        }`}
      >
        {renderContent(content)}
      </div>
    </div>
  );
}

ChatMessage.propTypes = {
  role: PropTypes.oneOf(["user", "assistant"]).isRequired,
  content: PropTypes.string.isRequired
};
