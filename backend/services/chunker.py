"""Text chunking utilities for ingest pipeline."""

from langchain_text_splitters import RecursiveCharacterTextSplitter


def chunk_text(text: str) -> list[str]:
    """Splits text into clean chunks using recursive separators and overlap."""

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=100,
        separators=["\n\n", "\n", ". ", " ", ""],
        length_function=len,
    )
    chunks = splitter.split_text(text or "")
    return [chunk.strip() for chunk in chunks if len(chunk.strip()) >= 50]
