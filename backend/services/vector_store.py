"""ChromaDB access layer for memory storage and retrieval."""

from typing import Any

import chromadb

PERSIST_DIRECTORY = "./chroma_db"
COLLECTION_NAME = "memories"

_client = chromadb.PersistentClient(path=PERSIST_DIRECTORY)
_collection = None


def initialize_collection() -> None:
    """Initializes or loads ChromaDB collection configured for cosine distance."""

    global _collection
    _collection = _client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def get_collection() -> Any:
    """Returns active collection, initializing it if necessary."""

    global _collection
    if _collection is None:
        initialize_collection()
    return _collection


def get_collection_count() -> int:
    """Returns total chunk count currently stored in collection."""

    collection = get_collection()
    return collection.count()


def warmup_vector_store() -> None:
    """Warms ChromaDB internals by running a safe startup access path."""

    collection = get_collection()
    count = collection.count()
    if count > 0:
        sample = collection.get(limit=1, include=["documents"])
        _ = sample.get("documents", [])


def url_exists(url: str) -> bool:
    """Checks if any chunk already exists for a URL using metadata filter."""

    collection = get_collection()
    results = collection.get(where={"url": {"$eq": url}}, limit=1)
    ids = results.get("ids", []) if results else []
    return len(ids) > 0


def store_chunks(
    chunks: list[str],
    embeddings: list[list[float]],
    metadata: dict,
    memory_id: str,
) -> int:
    """Stores chunk text, embeddings, and metadata in ChromaDB and returns stored count."""

    collection = get_collection()
    ids = [f"{memory_id}_{i}" for i in range(len(chunks))]
    metadatas = [
        {
            "memory_id": memory_id,
            "chunk_index": i,
            "url": metadata["url"],
            "title": metadata["title"],
            "platform": metadata["platform"],
            "favicon_url": metadata.get("favicon_url", ""),
            "content_preview": metadata.get("content_preview", ""),
            "timestamp": metadata.get("timestamp", ""),
        }
        for i in range(len(chunks))
    ]

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=metadatas,
    )
    return len(chunks)


def retrieve_relevant_chunks(query_embedding: list[float], n_results: int = 5) -> dict:
    """Retrieves nearest chunks for a query vector and returns raw Chroma result."""

    collection = get_collection()
    if collection.count() == 0:
        return {}

    try:
        return collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            include=["documents", "metadatas", "distances"],
        )
    except Exception:
        return {}


def get_unique_memories() -> list[dict]:
    """Returns unique pages grouped by memory_id from chunk metadata."""

    collection = get_collection()
    if collection.count() == 0:
        return []

    results = collection.get(include=["metadatas"])
    metadatas = results.get("metadatas", []) if results else []
    unique: dict[str, dict] = {}

    for metadata in metadatas:
        if not metadata:
            continue
        memory_id = metadata.get("memory_id")
        if memory_id and memory_id not in unique:
            unique[memory_id] = {
                "title": metadata.get("title", ""),
                "url": metadata.get("url", ""),
                "platform": metadata.get("platform", "web"),
                "timestamp": metadata.get("timestamp", ""),
            }

    return list(unique.values())


def delete_by_url(url: str) -> None:
    """Deletes all chunk records matching a source URL."""

    collection = get_collection()
    collection.delete(where={"url": {"$eq": url}})
