/*
 * Chat tab for querying saved memories through backend RAG pipeline.
 */

import { useEffect, useRef, useState } from "react";
import ChatInput from "./ChatInput";
import ChatMessage from "./ChatMessage";
import { queryBackend } from "../utils/api";

const CHAT_MESSAGES_KEY = "chat_messages";

export default function ChatTab() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  /** Clears chat messages from UI and extension storage. */
  const handleClearChat = async () => {
    setMessages([]);

    if (!chrome?.storage?.local) {
      return;
    }

    try {
      await chrome.storage.local.set({ [CHAT_MESSAGES_KEY]: [] });
    } catch (error) {
      console.warn("[CHAT_TAB] Failed to clear chat history:", error);
    }
  };

  useEffect(() => {
    const loadMessages = async () => {
      if (!chrome?.storage?.local) {
        return;
      }

      try {
        const data = await chrome.storage.local.get(CHAT_MESSAGES_KEY);
        const savedMessages = Array.isArray(data?.[CHAT_MESSAGES_KEY]) ? data[CHAT_MESSAGES_KEY] : [];
        setMessages(savedMessages);
      } catch (error) {
        console.warn("[CHAT_TAB] Failed to load chat history:", error);
      }
    };

    loadMessages();
  }, []);

  useEffect(() => {
    const persistMessages = async () => {
      if (!chrome?.storage?.local) {
        return;
      }

      try {
        await chrome.storage.local.set({ [CHAT_MESSAGES_KEY]: messages });
      } catch (error) {
        console.warn("[CHAT_TAB] Failed to persist chat history:", error);
      }
    };

    persistMessages();
  }, [messages]);

  /** Submits user question, appends user and assistant messages, and handles API errors. */
  const handleSend = async (question) => {
    const userMessage = {
      id: `user_${Date.now()}`,
      role: "user",
      content: question
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const result = await queryBackend(question);
      const assistantMessage = {
        id: `assistant_${Date.now()}`,
        role: "assistant",
        content: result.answer || "No response from backend."
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant_error_${Date.now()}`,
          role: "assistant",
          content: "I hit an error while searching your memory. Please try again."
        }
      ]);
      console.error("[CHAT_TAB] Query failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <section className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-end">
        <button
          type="button"
          onClick={handleClearChat}
          disabled={messages.length === 0 || isLoading}
          className="rounded-md border border-line bg-elevated px-2 py-1 text-xs font-medium text-textMuted transition duration-150 hover:text-textMain disabled:cursor-not-allowed disabled:opacity-40"
        >
          Clear Chat
        </button>
      </div>

      <div className="scrollbar-dark flex-1 space-y-3 overflow-y-auto rounded-xl border border-line bg-[#121212] p-3">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-elevated p-5 text-center text-sm text-textMuted">
            Ask anything about your saved pages...
          </div>
        ) : (
          messages.map((message) => <ChatMessage key={message.id} role={message.role} content={message.content} />)
        )}

        {isLoading && <ChatMessage role="assistant" content="Typing..." />}
        <div ref={messagesEndRef} />
      </div>

      <div className="pt-2">
        <ChatInput onSubmit={handleSend} disabled={isLoading} />
      </div>
    </section>
  );
}
