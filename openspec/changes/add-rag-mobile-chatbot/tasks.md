## 1. Phase 0 — Dev infrastructure

- [x] 1.1 Add env vars to `.env.example`: `OLLAMA_BASE_URL`, `OLLAMA_CHAT_MODEL`, `OLLAMA_EMBED_MODEL`, `QDRANT_URL`, `QDRANT_API_KEY`, `RAG_CHUNK_SIZE`, `RAG_CHUNK_OVERLAP`, `RAG_TOP_K`, `RAG_MIN_SCORE`
- [x] 1.2 Add Qdrant and Ollama to `docker-compose.yml` for local development
- [x] 1.3 Document model pull step: `ollama pull llama3.2` and `ollama pull nomic-embed-text`
- [x] 1.4 Install dependency: `@qdrant/js-client-rest` (Ollama uses native `fetch`, no OpenAI SDK)
- [x] 1.5 Extend health check to verify Qdrant and Ollama connectivity

## 2. Phase 1 — Vector store and Ollama client

- [x] 2.1 Create `src/vector-store/` module with Qdrant client wrapper (create collection, upsert, search, delete by filter)
- [x] 2.2 Create `src/ollama/` module with `OllamaService` — `embed(text)` via `/api/embeddings`, `chat(messages)` via `/api/chat`
- [x] 2.3 Add config validation for Ollama and Qdrant env vars on startup
- [x] 2.4 Write unit tests for `OllamaService` and `VectorStoreService` with mocked HTTP/Qdrant

## 3. Phase 2 — Knowledge ingestion (files + products + orders)

- [x] 3.1 Create `knowledge/` directory with sample FAQ markdown for local testing
- [x] 3.2 Add `Document` entity in MySQL (`id`, `sourceKey`, `sourceType`, `contentHash`, `lastIndexedAt`)
- [x] 3.3 Create `src/ingestion/` module with file loader for `.md` and `.txt`
- [x] 3.4 Implement `DbIngestionService` — serialize all `Product` records (name, SKU, description, price) into indexable text
- [x] 3.5 Implement order serialization — join `Order` + `Product`, emit status, quantity, total, date per order
- [x] 3.6 Implement recursive text chunker (~500 tokens, 50 overlap) with metadata (`sourceType`: `file` | `product` | `order`)
- [x] 3.7 Implement `IngestionService.ingestAll()` — files + products + orders, hash check, chunk, Ollama embed, Qdrant upsert
- [x] 3.8 Add `POST /api/v1/admin/ingest` endpoint (dev-only flag for v1)
- [x] 3.9 Add `npm run ingest` script calling ingestion service
- [x] 3.10 Write e2e test: ingest sample doc + seeded product/order → verify vectors in Qdrant

## 4. Phase 3 — RAG retrieval

- [x] 4.1 Create `src/rag/` module with `RetrievalService`
- [x] 4.2 Implement query embedding via Ollama + top-k Qdrant search with min score filter
- [x] 4.3 Build context formatter and prompt template (system + context + history + question)
- [x] 4.4 Implement `ChatGenerationService` calling Ollama chat model with assembled prompt
- [x] 4.5 Map retrieval results to `sources[]` payload (title, sourceType, snippet, score)
- [x] 4.6 Handle no-context case with safe fallback message (no fabricated facts)
- [x] 4.7 Write unit tests for retrieval scoring, context assembly, and fallback behavior

## 5. Phase 4 — Chat API (React Native MVP)

- [x] 5.1 Add `ChatSession` and `ChatMessage` TypeORM entities and run migration (no `userId` column in v1)
- [x] 5.2 Create `src/chat/` module with DTOs and validation (`CreateSessionDto`, `SendMessageDto`)
- [x] 5.3 Implement `POST /api/v1/chat/sessions` — create session (no auth)
- [x] 5.4 Implement `GET /api/v1/chat/sessions` — paginated list of all sessions
- [x] 5.5 Implement `GET /api/v1/chat/sessions/:id/messages` — paginated history
- [x] 5.6 Implement `POST /api/v1/chat/sessions/:id/messages` — persist user msg, run RAG via Ollama, persist assistant reply, return response with sources
- [x] 5.7 Auto-set session title from first user message (truncated)
- [x] 5.8 Write e2e tests for full chat flow: create session → send message → receive RAG reply

## 6. Phase 5 — React Native integration hardening

- [ ] 6.1 Add consistent error envelope filter (`statusCode`, `code`, `message`)
- [ ] 6.2 Configure CORS for React Native Metro dev origins
- [ ] 6.3 Add `@nestjs/swagger` and document all chat endpoints (no auth scheme in v1)
- [ ] 6.4 (Optional) Add `POST /api/v1/chat/sessions/:id/messages/stream` SSE endpoint for Ollama streamed tokens
- [ ] 6.5 Publish OpenAPI spec / React Native integration guide (endpoints, sample payloads, sessionId flow)

## 7. Phase 6 — Operations and quality

- [ ] 7.1 Add `@nestjs/throttler` rate limiting on chat message endpoint
- [ ] 7.2 Add structured logging for chat latency, Ollama response time, and retrieval scores (no PII)
- [ ] 7.3 Add `POST /api/v1/chat/messages/:id/feedback` endpoint (thumbs up/down)
- [ ] 7.4 Document re-index procedure when `knowledge/`, products, or orders change
- [ ] 7.5 Add scheduled or post-mutation hook to trigger incremental re-ingest after product/order CRUD changes
- [ ] 7.6 (Future) Add JWT auth — `userId` on sessions, scope list/access by token

## 8. React Native app integration (client-side checklist)

- [ ] 8.1 Add Chat screen with `FlatList` message list and `TextInput` + send button
- [ ] 8.2 Call chat API with plain `fetch`/Axios — no Authorization header in v1
- [ ] 8.3 Persist `sessionId` in AsyncStorage; create new session on first visit or restore existing
- [ ] 8.4 Implement send message → show loading state → display assistant reply and source citations (with `sourceType` badges)
- [ ] 8.5 Load paginated history via `GET .../messages` when opening a session
- [ ] 8.6 Handle errors: 404 unknown session, 429 rate limit, 503 Ollama/backend unavailable
- [ ] 8.7 (Optional) Integrate `react-native-sse` for streaming replies and typing indicator
