/*
 * API helpers for FastAPI backend communication.
 */

const BASE_URL = "http://localhost:8000";

/**
 * Saves page payload to ingest endpoint.
 * @param {Object} pageData
 * @returns {Promise<{status:string, chunks_stored:number, message:string}>}
 */
export const saveToBackend = async (pageData) => {
  const response = await fetch(`${BASE_URL}/ingest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(pageData)
  });

  if (!response.ok) {
    const text = await response.text();
    return { status: "error", chunks_stored: 0, message: text || "Failed to save page" };
  }

  return response.json();
};

/**
 * Queries backend RAG endpoint with natural language question.
 * @param {string} question
 * @returns {Promise<{answer:string}>}
 */
export const queryBackend = async (question) => {
  const response = await fetch(`${BASE_URL}/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Query failed");
  }

  return response.json();
};

/**
 * Deletes all chunks for a given URL from backend memory store.
 * @param {string} url
 * @returns {Promise<{status:string}>}
 */
export const deleteMemoryFromBackend = async (url) => {
  const response = await fetch(`${BASE_URL}/memories`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Delete failed");
  }

  return response.json();
};
