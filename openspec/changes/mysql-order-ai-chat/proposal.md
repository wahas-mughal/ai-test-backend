## Why

The project needs an AI assistant that answers short, factual questions **only from order and product data in MySQL** — order status, totals, quantities, product names, SKUs, and dates — not general world knowledge. OpenAI credentials and SQL validation must live server-side; the chat endpoint belongs on the **existing NestJS app** so clients use a single origin (`localhost:3000`).

The NestJS app already owns the MySQL schema and seed data (`products`, `orders`). Chat will query those same tables — no parallel schema or separate process.

## What Changes

- Add a **NestJS `ChatModule`** with OpenAI orchestration and validated read-only SQL
- **Reuse the existing MySQL connection** and tables (`products`, `orders`) via root `.env` `DB_*` vars
- Extend seed data if needed for lookup and aggregate chat questions
- Create a **read-only MySQL user** with `SELECT` on `orders` and `products` for chat queries
- Implement **grounded Q&A**: natural-language question → validated read-only SQL (including JOINs) → execute → concise answer
- Expose **`POST /api/chat`** (streaming) and **`GET /api/health`** on the NestJS server (port 3000)
- Add `OPENAI_API_KEY` to root `.env.example`

## Capabilities

### New Capabilities

- `order-data-chat`: Grounded conversational Q&A over existing MySQL `orders` and `products` records — natural-language questions, read-only access, answers limited to retrieved context, and explicit fallback when data is missing or the question is off-topic
- `chat-backend`: NestJS chat module — `/api/chat` endpoint, `/api/health`, OpenAI integration, read-only SQL execution, validation, limits, and streaming responses

### Modified Capabilities

- _(none in this change — mobile `chat-ui` integration is out of scope here; see note below)_

## Impact

- **NestJS app** (`src/`): New `chat/` module; optional seed expansion in `src/seed/seed.ts`
- **Existing routes unchanged**: `GET /products`, `GET /orders` remain at root (no `/api` prefix)
- **New routes on :3000**: `POST /api/chat`, `GET /api/health`
- **Dependencies**: `ai`, `@ai-sdk/openai`, `mysql2` (read-only query pool) added to root `package.json`
- **Environment**: `OPENAI_API_KEY` plus existing `DB_*` in root `.env`
- **SQL whitelist**: `orders` and `products` tables only; JOINs allowed

## Scope note

`specs/chat-ui/spec.md` describes React Native UI changes. Those are **not in `tasks.md`** and remain a follow-up change after curl verification against `http://localhost:3000/api/chat`.
