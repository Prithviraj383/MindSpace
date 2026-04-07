"""Embedding model utilities for vector generation."""

from sentence_transformers import SentenceTransformer

MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
MODEL = SentenceTransformer(MODEL_NAME)


def warmup_model() -> None:
    """Warms embedding model to reduce first-request latency."""

    MODEL.encode(["warmup"], batch_size=1)


def embed_text(text: str) -> list[float]:
    """Embeds a single input string and returns a Python float list."""

    vector = MODEL.encode(text or "", batch_size=1)
    return vector.tolist()


def embed_texts(texts: list[str]) -> list[list[float]]:
    """Embeds a batch of strings and returns list of vectors."""

    vectors = MODEL.encode(texts, batch_size=32)
    return vectors.tolist()
