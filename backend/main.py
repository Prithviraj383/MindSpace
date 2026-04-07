"""FastAPI entrypoint for AI Digital Memory backend."""

import hashlib
import traceback
from typing import Any, Dict, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from schemas import (
    DeleteMemoryRequest,
    IngestRequest,
    IngestResponse,
    QueryRequest,
    QueryResponse,
)
from services.chunker import chunk_text
from services.embedder import embed_text, embed_texts, warmup_model
from services.llm import generate_answer
from services.vector_store import (
    delete_by_url,
    get_collection_count,
    get_unique_memories,
    initialize_collection,
    retrieve_relevant_chunks,
    store_chunks,
    warmup_vector_store,
    url_exists,
)

MAX_INGEST_CHARS = 50000
RELEVANCE_THRESHOLD = 0.7

app = FastAPI(title="AI Digital Memory API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _log_traceback(prefix: str) -> None:
    """Prints formatted traceback for server-side diagnostics."""

    print(prefix)
    print(traceback.format_exc())


@app.on_event("startup")
async def startup_event() -> None:
    """Initializes persistent services and warms cold-start paths."""

    try:
        initialize_collection()
        warmup_vector_store()
        warmup_model()
        count = get_collection_count()
        print(f"[STARTUP] Chroma collection warmup count: {count}")
        print("Backend ready")
    except Exception:
        _log_traceback("[STARTUP] Initialization failed")


@app.post("/ingest", response_model=IngestResponse)
async def ingest(request: IngestRequest) -> IngestResponse:
    """Ingests webpage text into vector memory store with duplicate detection."""

    try:
        print(f"[INGEST] Received: {request.title} from {request.platform}")

        if url_exists(request.url):
            return IngestResponse(status="duplicate", chunks_stored=0, message="Already saved")

        normalized_text = (request.full_text or "").strip()
        if len(normalized_text) > MAX_INGEST_CHARS:
            normalized_text = normalized_text[:MAX_INGEST_CHARS]

        chunks = chunk_text(normalized_text)
        print(f"[INGEST] Chunks: {len(chunks)}")

        if not chunks:
            return IngestResponse(status="success", chunks_stored=0, message="Saved 0 chunks")

        embeddings = embed_texts(chunks)
        print("[INGEST] Embeddings generated")

        memory_id = hashlib.md5(request.url.encode("utf-8")).hexdigest()
        metadata: Dict[str, Any] = {
            "title": request.title,
            "url": request.url,
            "platform": request.platform,
            "favicon_url": request.favicon_url,
            "content_preview": request.content_preview,
            "timestamp": request.timestamp,
        }

        stored_count = store_chunks(
            chunks=chunks,
            embeddings=embeddings,
            metadata=metadata,
            memory_id=memory_id,
        )
        print("[INGEST] Stored in ChromaDB")
        print(f"[INGEST] Done: {stored_count} chunks saved")
        return IngestResponse(
            status="success",
            chunks_stored=stored_count,
            message=f"Saved {stored_count} chunks",
        )
    except Exception as exc:
        _log_traceback("[INGEST] Unhandled exception")
        raise HTTPException(status_code=500, detail=f"Ingest failed: {exc}") from exc


@app.post("/query", response_model=QueryResponse)
async def query(request: QueryRequest) -> QueryResponse:
    """Runs semantic retrieval and LLM answer generation for user question."""

    try:
        print(f"[QUERY] Question: {request.question}")
        query_vector = embed_text(request.question)
        print("[QUERY] Query embedded")

        results = retrieve_relevant_chunks(query_embedding=query_vector, n_results=5)
        documents: List[str] = []
        metadatas: List[Dict[str, Any]] = []
        distances: List[float] = []

        if results:
            documents = results.get("documents", [[]])[0] or []
            metadatas = results.get("metadatas", [[]])[0] or []
            distances = results.get("distances", [[]])[0] or []

        print(f"[QUERY] Retrieved {len(documents)} chunks")

        filtered_chunks: List[str] = []
        filtered_metadata: List[Dict[str, Any]] = []
        for idx, chunk in enumerate(documents):
            distance = distances[idx] if idx < len(distances) else 1.0
            if distance < RELEVANCE_THRESHOLD:
                filtered_chunks.append(chunk)
                filtered_metadata.append(metadatas[idx] if idx < len(metadatas) else {})

        print("[QUERY] Calling Groq API")
        answer = generate_answer(
            question=request.question,
            context_chunks=filtered_chunks,
            source_metadata=filtered_metadata,
        )
        print("[QUERY] Answer generated")
        return QueryResponse(answer=answer, sources=filtered_metadata)
    except Exception as exc:
        _log_traceback("[QUERY] Unhandled exception")
        raise HTTPException(status_code=500, detail=f"Query failed: {exc}") from exc


@app.get("/health")
async def health() -> Dict[str, str]:
    """Returns backend health status."""

    return {"status": "ok", "message": "Backend running"}


@app.get("/memories")
async def memories() -> Dict[str, Any]:
    """Returns vector chunk count and unique page-level memory list."""

    try:
        count = get_collection_count()
        pages = get_unique_memories()
        return {"count": count, "pages": pages}
    except Exception as exc:
        _log_traceback("[MEMORIES] Failed to list memories")
        raise HTTPException(status_code=500, detail=f"Unable to list memories: {exc}") from exc


@app.delete("/memories")
async def delete_memory(request: DeleteMemoryRequest) -> Dict[str, str]:
    """Deletes all chunk records associated with a given source URL."""

    try:
        delete_by_url(request.url)
        return {"status": "deleted"}
    except Exception as exc:
        _log_traceback("[MEMORIES] Failed to delete memory")
        raise HTTPException(status_code=500, detail=f"Unable to delete memory: {exc}") from exc