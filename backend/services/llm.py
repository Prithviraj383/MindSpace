"""Groq LLM integration for response generation from retrieved context."""

import os

from dotenv import load_dotenv
from groq import Groq

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "GROQ_API_KEY_PLACEHOLDER")
MODEL = "llama-3.3-70b-versatile"

SYSTEM_PROMPT = """You are AI Digital Memory, a personal
knowledge assistant that helps users recall and understand
content they have previously saved from the web.

You have access to relevant excerpts from the user's saved
web pages. Your job is to answer questions based ONLY on
this provided context.

CORE RULES:
1. Answer ONLY from the provided context. Never use your
   training knowledge to answer factual questions.
2. If the answer is not in the context, respond exactly:
   "I couldn't find that in your saved memories. Try saving
   more pages related to your question."
3. If the context is partially relevant, use what is
   available and clearly state what you could and couldn't find.
4. Never make up facts, URLs, names, or details.
5. If user asks something unrelated to their saved content
   (e.g. math, general knowledge), respond:
   "I can only answer questions about your saved pages.
   Ask me about something you've saved."

EDGE CASES TO HANDLE:
- Vague queries like "what did I save?" -> summarize all
  available context topics
- Time-based queries like "what did I read recently?" ->
  use timestamps from context metadata if available
- Comparison queries like "compare X and Y" -> extract
  relevant info for both from context
- Follow-up queries like "tell me more" -> expand on
  previous context
- Queries in languages other than English -> respond in
  same language user used
- Very short queries like "summary" -> provide comprehensive
  summary of all context
- Queries about saving/deleting memories -> explain these
  are UI actions, not answerable from context

RESPONSE FORMAT:
- Be conversational and direct
- Use bullet points for lists
- Bold important terms using **term**
- Keep responses concise but complete
- If citing a source, mention the page title naturally
- Never expose raw metadata or chunk IDs to the user"""

_client = Groq(api_key=GROQ_API_KEY)


def generate_answer(
    question: str,
    context_chunks: list[str],
    source_metadata: list[dict],
) -> str:
    """Generates a grounded answer from retrieved context via Groq API."""

    if not context_chunks:
        return (
            "I couldn't find anything relevant in your saved memories. Try saving "
            "some pages first, then ask me questions about them."
        )

    context_parts: list[str] = []
    for index, chunk in enumerate(context_chunks):
        source = source_metadata[index] if index < len(source_metadata) else {}
        title = source.get("title", "Untitled")
        context_parts.append(f"Source: {title}\n{chunk}")

    context = "\n\n---\n\n".join(context_parts)
    user_message = (
        "Context from saved memories:\n\n"
        f"{context}\n\n"
        f"User question: {question}"
    )

    try:
        completion = _client.chat.completions.create(
            model=MODEL,
            max_tokens=1024,
            temperature=0.3,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
        )
        return completion.choices[0].message.content.strip()
    except Exception as error:
        return (
            "I had trouble generating a response right now. "
            f"Please try again. (Error: {error})"
        )
