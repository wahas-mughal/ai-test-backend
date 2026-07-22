## Why

The mobile app needs an AI assistant that answers questions grounded in our own product, order, and policy data—not generic LLM guesses. Retrieval Augmented Generation (RAG) lets us index trusted content, retrieve relevant context at query time, and generate accurate, citeable responses. This backend (NestJS + MySQL) is the natural place to host ingestion, retrieval, and chat APIs the mobile client can call.

## What Changes

- Add a knowledge ingestion pipeline: load documents (and optionally DB-derived content), chunk, embed, and store vectors in a vector database.
- Add a RAG retrieval layer that finds top-k relevant chunks for a user question.
- Add mobile-facing chat API endpoints: send message, get RAG-augmented reply, list/create chat sessions, fetch history.
- Integrate **Ollama** for local LLM chat generation and embeddings via environment configuration.
- Add conversation persistence (MySQL) for session and message history.
- Expose a stable REST contract (and optional SSE streaming) designed for mobile clients.
- Add operational basics: health checks, rate limiting hooks, and re-indexing support.

## Capabilities

### New Capabilities

- `knowledge-ingestion`: Document and content ingestion, chunking, embedding, and vector index management.
- `rag-retrieval`: Semantic search over the vector index and context assembly for the LLM prompt.
- `mobile-rag-chat`: Mobile-facing chat sessions, message exchange, and RAG-powered responses.

### Modified Capabilities

- _(none — no existing main specs in `openspec/specs/`)_

## Impact

- **Backend**: New NestJS modules (`chat`, `rag`, `embeddings`, `vector-store`, `ingestion`), new env vars (`OLLAMA_BASE_URL`, `OLLAMA_CHAT_MODEL`, `OLLAMA_EMBED_MODEL`, Qdrant URL, chunk settings).
- **Database**: New tables for `chat_sessions`, `chat_messages`; `documents` metadata table; ingestion exports **products** and **orders** from existing MySQL tables into the vector index.
- **Dependencies**: Ollama HTTP client (native `fetch`), vector DB client (`@qdrant/js-client-rest`), text splitting utilities.
- **Mobile app (React Native)**: Chat screen and flows; `fetch`/Axios against `/api/v1/chat/*`; store `sessionId` locally (no auth in v1).
- **Ops**: One-time and periodic ingestion jobs; vector index rebuild path; API key and PII handling review.
