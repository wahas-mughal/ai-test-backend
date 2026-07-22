## Context

This NestJS backend (`ai-test-backend`) currently exposes REST APIs for **products** and **orders** backed by MySQL via TypeORM. There is no AI or chat functionality yet. The **React Native** mobile app will consume new chat endpoints from this backend; the backend owns ingestion, retrieval, LLM calls, and session storage.

**Resolved decisions:**

- **Mobile:** React Native
- **Auth:** None for v1 — chat endpoints are open; JWT can be added later
- **Knowledge v1:** Include static docs **and** live products/orders data in the index
- **LLM provider:** Ollama (local/self-hosted) for both chat and embeddings — not OpenAI

RAG flow:

```
React Native App → Chat API → RAG Service → Qdrant (retrieve chunks)
                                        ↓
                                   Ollama (embed + generate)
                                        ↓
                                   MySQL (sessions, messages, ingestion metadata)
```

## Goals / Non-Goals

**Goals:**

- Deliver a phased, shippable RAG chatbot backend the React Native app can integrate incrementally.
- Ground answers in indexed knowledge: FAQs/docs **plus** products and orders from MySQL.
- Use Ollama for zero per-token cloud cost and full data locality.
- Provide stable REST endpoints for sessions, messages, and RAG replies.
- Ship without auth for v1 to unblock mobile integration; add JWT in a later phase.
- Support re-indexing when knowledge sources or DB data changes.

**Non-Goals:**

- Building the React Native UI in this repo (contract + checklist only).
- Fine-tuning or training custom models (use Ollama pulled models as-is).
- Real-time voice chat or multimodal (images/audio) in v1.
- Replacing existing orders/products CRUD APIs.

## Decisions

### 1. Vector store: Qdrant (self-hosted or cloud)

**Choice:** Qdrant via `@qdrant/js-client-rest`.

**Rationale:** Purpose-built for vector search, simple REST API, good NestJS integration, free tier for dev. Alternatives: Pinecone (managed, cost at scale), pgvector (MySQL lacks native pgvector).

### 2. LLM + embeddings: Ollama

**Choice:**

- **Chat model:** `llama3.2` (or `mistral`) via Ollama `/api/chat`
- **Embedding model:** `nomic-embed-text` via Ollama `/api/embeddings`

**Rationale:** Runs locally/self-hosted — no OpenAI API keys, data stays on your infra, predictable dev cost. Ollama exposes a simple HTTP API callable from NestJS with `fetch`. Alternatives rejected: OpenAI (cloud cost + data egress), full LangChain stack (unnecessary weight for v1).

**Config:**

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_CHAT_MODEL=llama3.2
OLLAMA_EMBED_MODEL=nomic-embed-text
```

**Dev setup:** Add Ollama to Docker Compose (or run natively) and pull models on first boot:

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

### 3. Orchestration: thin custom services

**Choice:** NestJS services — `OllamaService`, `IngestionService`, `RetrievalService`, `ChatService` — no LangChain v1.

**Rationale:** Ollama HTTP is straightforward; keeps the codebase readable.

### 4. Chunking strategy

**Choice:** Recursive character splitter — ~500 tokens per chunk, 50-token overlap; metadata: `source`, `title`, `chunkIndex`, `documentId`, `sourceType` (`file` | `product` | `order`).

**Rationale:** Works for markdown docs and serialized DB records.

### 5. Mobile API shape

**Choice:** REST under `/api/v1/chat` with JSON; optional SSE on `POST /api/v1/chat/sessions/:id/messages/stream` in Phase 5 (React Native can use `react-native-sse` or polling until then).

**Rationale:** REST works with standard React Native `fetch`; SSE is optional enhancement.

### 6. Session storage

**Choice:** MySQL tables `chat_sessions` and `chat_messages`; vectors in Qdrant only.

### 7. Auth: none for v1

**Choice:** Chat endpoints (`/api/v1/chat/*`) are **unauthenticated** for now. Sessions are identified by `sessionId` only; the React Native app stores and passes the ID locally (AsyncStorage).

**Rationale:** Removes auth as a blocker during initial RAG development and mobile integration. JWT can be layered on later without changing the core chat/RAG flow.

**Future:** When auth is added, introduce `userId` on `chat_sessions` and scope list/access by JWT payload — no API shape changes required beyond optional auth header.

### 8. Knowledge sources (v1 — includes DB data)

**Choice:**

1. Static files in `knowledge/` (markdown/txt FAQs, policies)
2. **Products** — each product serialized as indexable text (name, SKU, description, price)
3. **Orders** — each order serialized with product name, quantity, status, total, date

Ingestion runs all three sources on `ingestAll()`. DB records use `sourceType: product|order` and content-hash based on serialized payload for incremental skip.

**Rationale:** User confirmed orders/products must be in v1 so the assistant can answer domain questions ("What's the status of order #5?", "Which products cost under $50?").

## Phased Delivery Plan

| Phase | Focus | React Native can… |
|-------|-------|-------------------|
| **0** | Dev infra (Qdrant + Ollama) | — |
| **1** | Vector DB + Ollama embeddings | — |
| **2** | Ingestion (files + products + orders) | — |
| **3** | RAG retrieval | — |
| **4** | Chat API (non-streaming) | Send messages, get replies, view history |
| **5** | Mobile hardening | Swagger, CORS, optional SSE |
| **6** | Ops & quality | Feedback, re-index, monitoring |

### Phase 0 — Dev infrastructure

- Env vars: `OLLAMA_BASE_URL`, `OLLAMA_CHAT_MODEL`, `OLLAMA_EMBED_MODEL`, `QDRANT_URL`, chunk/retrieval tunables.
- Docker Compose: Qdrant + Ollama services; document model pull step.
- Health endpoint checks Qdrant **and** Ollama reachability.

### Phase 1 — Vector store and Ollama client

- `VectorStoreModule` — Qdrant collection create/upsert/search.
- `OllamaService` — `/api/embeddings` and `/api/chat` wrappers.
- Unit tests with mocked HTTP.

### Phase 2 — Knowledge ingestion (files + DB)

- File loader from `knowledge/`.
- `DbIngestionService` — query `Product` and `Order` (+ join product), serialize to text, chunk, embed.
- `POST /api/v1/admin/ingest` and `npm run ingest`.
- `documents` metadata in MySQL with `sourceType` and content hash.

### Phase 3 — RAG retrieval

- `RetrievalService`: Ollama embed query → Qdrant top-k → context block.
- Prompt template for Ollama chat with system + context + history + question.
- Fallback when no chunks pass score threshold.

### Phase 4 — Chat API (MVP for React Native)

- `ChatSession`, `ChatMessage` entities.
- Endpoints under `/api/v1/chat/*` (no auth for v1).
- Response includes `sources[]` with `sourceType` so RN can show "from order #5" vs "from FAQ".

### Phase 5 — React Native integration hardening

- Error envelope, pagination, CORS for Metro dev server.
- Swagger for RN team.
- Optional SSE streaming (`react-native-sse`).

### Phase 6 — Operations and quality

- Rate limiting, logging, feedback endpoint.
- Re-index on schedule or when products/orders/files change.

## Module Layout

```
src/
  chat/           # ChatController, ChatService, entities, DTOs
  rag/            # RetrievalService, prompt builder, ChatGenerationService
  ingestion/      # IngestionService, file loader, DbIngestionService
  ollama/         # OllamaService (embeddings + chat HTTP client)
  vector-store/   # Qdrant client wrapper
```

## Data Model (MySQL)

**chat_sessions** — `id`, `title`, `createdAt`, `updatedAt` (no `userId` until auth is added)

**chat_messages** — `id`, `sessionId`, `role`, `content`, `sources` (json), `createdAt`

**documents** — `id`, `sourceKey` (filename or `product:123`), `sourceType`, `contentHash`, `lastIndexedAt`

## DB serialization examples (ingestion)

**Product chunk:**

```
Product #3 — Wireless Headphones (SKU: WH-100)
Price: $79.99
Description: Noise-cancelling over-ear headphones with 30h battery.
```

**Order chunk:**

```
Order #12 — Status: shipped
Product: Wireless Headphones (SKU: WH-100)
Quantity: 2 | Total: $159.98 | Created: 2026-03-01
```

## React Native Integration Contract

**Stack:** React Native.

**Client responsibilities:**

1. Create or restore `sessionId` in AsyncStorage.
2. Call chat endpoints with no auth header (v1).
3. `POST .../messages` → render `content` + `sources`.
4. Paginate history on screen focus using the stored `sessionId`.

**Recommended RN libraries:**

- HTTP: existing app client (Axios/fetch)
- Session persistence: `@react-native-async-storage/async-storage`
- Optional streaming: `react-native-sse`

**Example response:**

```json
{
  "messageId": "uuid",
  "role": "assistant",
  "content": "Order #12 for Wireless Headphones is shipped.",
  "sources": [
    { "title": "Order #12", "sourceType": "order", "snippet": "...", "score": 0.91 }
  ]
}
```

## Risks / Trade-offs

- **[Hallucination]** → Require retrieval context; return `sources`; low temperature; no-context fallback.
- **[Ollama latency]** → Local GPU helps; use smaller chat model for dev; cap context window and k.
- **[Model quality vs OpenAI]** → Acceptable for v1 with good retrieval; can swap Ollama model name without architecture change.
- **[Ollama downtime]** → Health check fails; chat returns 503; document restart/pull procedure.
- **[Stale DB index]** → Re-run ingest after product/order changes; hash-based incremental skip.
- **[No auth in v1]** → Anyone with a `sessionId` can access that session; acceptable for dev/staging only — add JWT before production (Phase 6.6).
- **[PII in orders]** → v1 indexes all orders; scope by user when JWT is added later.

## Migration Plan

1. Deploy Qdrant + Ollama (Docker Compose locally).
2. Pull Ollama models (`llama3.2`, `nomic-embed-text`).
3. Run MySQL migrations for chat + document tables.
4. Run initial ingest (files + products + orders).
5. Deploy backend; React Native integrates against staging Swagger.
6. Rollback: disable chat via env flag; additive tables/services only.

## Resolved Questions

| Question | Decision |
|----------|----------|
| Mobile framework | **React Native** |
| Auth | **None for v1** — open endpoints; JWT deferred to Phase 6 |
| Orders/products in v1 | **Yes** — ingested alongside static docs in Phase 2 |
| LLM provider | **Ollama** (not OpenAI) for chat + embeddings |

## Remaining Open Question

- Preferred hosted Qdrant vs self-managed for production?
