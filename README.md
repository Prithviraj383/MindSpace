# MINDSPACE(v2- in progress)

MINDSPACE is a complete end-to-end browser memory system:
- Chrome Extension side panel built with React + Vite + Tailwind
- FastAPI backend with end-to-end RAG pipeline
- ChromaDB as the only database for vectors and metadata
- Groq LLaMA-3.3 for grounded answers over saved pages

## Architecture

### Capture Flow
1. User clicks Save Page to Memory in side panel
2. Content script extracts clean text (Readability + fallback)
3. Background worker posts payload to backend `/ingest`
4. Backend chunks text, embeds with sentence transformers, stores in ChromaDB
5. Backend returns `success` or `duplicate`
6. UI shows confirmation state

### Query Flow
1. User asks question in Chat tab
2. Side panel posts question to backend `/query`
3. Backend embeds query and retrieves relevant chunks
4. Backend calls Groq with strict memory-grounded system prompt
5. Answer is returned and rendered in chat

## Project Structure

- `front-end-proto/` Chrome extension project
- `backend/` FastAPI API and RAG services
- `backend/services/chunker.py` Chunking logic
- `backend/services/embedder.py` Embedding model utilities
- `backend/services/vector_store.py` ChromaDB access layer
- `backend/services/llm.py` Groq integration
- `requirements.txt` root wrapper that points to backend dependencies
- `TEST_QUERIES.md` demo/QA validation prompts and expected behavior

`data_ingestion/` and `query_pipeline/` are legacy folders from earlier prototypes and are not part of the active runtime path.

## Environment Setup

Create and edit this file:
- `backend/.env`

Set:
- `GROQ_API_KEY=YOUR_REAL_GROQ_API_KEY`

The backend currently ships with placeholder value and will use it until you replace it.

## Run Commands

### Backend
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Alternative install from repo root:
```bash
pip install -r requirements.txt
```

Note: root `requirements.txt` is a thin wrapper that includes `backend/requirements.txt`.

### Frontend (Extension Build)
```bash
cd front-end-proto
npm install
npm run build
```

### Load Extension in Chrome
1. Open `chrome://extensions`
2. Enable Developer Mode
3. Click Load unpacked
4. Select `front-end-proto/dist`

### Reload After Changes
```bash
cd front-end-proto && npm run build
```
Then click refresh on the extension card in `chrome://extensions`.

## API Endpoints

- `GET /health` backend health
- `POST /ingest` save page chunks
- `POST /query` ask question over memories
- `GET /memories` list unique saved pages + count
- `DELETE /memories` delete all chunks by URL

## Review Checklist Coverage

Implemented and verified:
- Content capture without page refresh
- Background retry injection when receiver is missing
- Side panel message retry for delayed mount timing
- Guard for empty Chroma collection query
- Embedding model warmup on startup
- Chroma vector-store warmup on startup
- Long-page truncation to 50,000 chars
- Storage quota-safe local data (no full text in chrome.storage)

## Validation Queries

Use `TEST_QUERIES.md` to run all query categories and evaluate response quality.

NOTE: this repo contains the code of v1 which was originally in private repo of hackathon , the v2 code also will be in this repo only.
