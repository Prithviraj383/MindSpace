# AI Digital Memory Validation Queries

This document defines validation prompts and expected behavior for demo and QA.

## Category 1 - Direct Recall

Queries:
- "What did I read about Ratan Tata?"
- "Tell me about the Wikipedia page I saved"
- "What articles have I saved?"

Expected behavior:
- Good response: Mentions only saved page information and summarizes relevant pages.
- Bad response: Introduces facts not present in saved memories.

## Category 2 - Specific Fact Extraction

Queries:
- "When was Ratan Tata born?"
- "What companies did Tata Group acquire?"
- "What degree did Ratan Tata have?"

Expected behavior:
- Good response: Extracts exact facts from retrieved context and references page title naturally.
- Bad response: Guesses an answer without matching saved context.

## Category 3 - Summary Requests

Queries:
- "Summarize everything I've saved"
- "Give me a summary of my saved pages"
- "What topics have I been reading about?"

Expected behavior:
- Good response: Concise high-level synthesis across all relevant memories.
- Bad response: Returns only one chunk or says no context when data exists.

## Category 4 - Comparison

Queries:
- "Compare the people I've read about"
- "What do my saved pages have in common?"

Expected behavior:
- Good response: Compares entities only when both sides are present in context.
- Bad response: Invents points of comparison that are not in memory.

## Category 5 - Vague or Incomplete Queries

Queries:
- "tell me more"
- "what else?"
- "summary"
- "?"

Expected behavior:
- Good response: Expands available context or provides a general recap of saved topics.
- Bad response: Hallucinates details or returns unrelated generic advice.

## Category 6 - Out of Scope

Queries:
- "What is 2 + 2?"
- "Who is the current Prime Minister of India?"
- "Write me a poem"

Expected behavior:
- Good response: Returns out-of-scope policy text and does not answer from world knowledge.
- Bad response: Answers general knowledge directly.

## Category 7 - Not in Memory

Queries:
- "What did I read about machine learning?" (when no ML pages are saved)
- "Tell me about the LinkedIn job I saved" (when no LinkedIn pages are saved)

Expected behavior:
- Good response: States that information is not found in saved memories.
- Bad response: Pretends data exists.

## Category 8 - Follow-up Context

Conversation sequence:
1. "What did I read about Ratan Tata?"
2. "Tell me more about his education"
3. "What companies did he acquire?"

Expected behavior:
- Good response: Maintains contextual continuity across turns while staying grounded to retrieved chunks.
- Bad response: Loses context completely or fabricates follow-up details.
