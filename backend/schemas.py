"""Pydantic schema definitions for AI Digital Memory backend API."""

from typing import Optional

from pydantic import BaseModel


class IngestRequest(BaseModel):
    """Request body for ingesting a saved page into memory."""

    title: str
    url: str
    platform: str
    favicon_url: Optional[str] = ""
    content_preview: str
    full_text: str
    timestamp: str


class QueryRequest(BaseModel):
    """Request body for querying saved memories."""

    question: str


class IngestResponse(BaseModel):
    """Response body for ingest endpoint."""

    status: str
    chunks_stored: Optional[int] = 0
    message: str


class QueryResponse(BaseModel):
    """Response body for query endpoint."""

    answer: str
    sources: Optional[list] = []


class DeleteMemoryRequest(BaseModel):
    """Request body for deleting a memory by page URL."""

    url: str