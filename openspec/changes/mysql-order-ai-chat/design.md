## Context

This change extends the **NestJS app** in `src/` with a chat module. The app already exposes `GET /products` and `GET /orders` via TypeORM on port **3000**. Chat adds `POST /api/chat` and `GET /api/health` on the same server and process.

Chat uses a dedicated read-only MySQL connection (`mysql2` pool) for AI-generated SQL, separate from TypeORM's connection used by CRUD routes. Both hit the same database and tables.

## Goals / Non-Goals

**Goals:**

- `POST /api/chat` and `GET /api/health` on NestJS `:3000`
- LLM schema context for **`products`** and **`orders`** (including FK + JOIN examples)
- Read-only MySQL user with `SELECT` on both tables for chat queries
- Text-to-SQL with JOIN support, validation, 5s timeout, max 50 rows
- OpenAI via Vercel AI SDK + `@ai-sdk/openai`
- Streaming response compatible with mobile fetch/SSE
- Curl verification against `http://localhost:3000/api/chat`

**Non-Goals:**

- Separate Express `server/` package or second port
- React Native / `chat-ui` wiring in this change
- New tables or Docker MySQL
- Write operations via chat
- Multi-tenant auth in v1
- Moving existing `/products` and `/orders` under `/api`

## Decisions

### 1. Chat as a NestJS module on :3000

```
Client ──POST /api/chat──▶ NestJS (:3000)
                                │
                        ┌───────┴────────┐
                        ▼                ▼
                     OpenAI      MySQL (products + orders)
                   (gpt-4o-mini)
                                │
                    TypeORM (existing GET routes)
                    mysql2 pool (chat read-only SQL)
```

**Rationale:** Single server for mobile and curl; no CORS/port confusion. Existing product/order list APIs stay unchanged.

### 2. Route layout

| Method | Path | Module |
|--------|------|--------|
| GET | `/products` | `ProductsModule` (existing) |
| GET | `/orders` | `OrdersModule` (existing) |
| GET | `/api/health` | `ChatModule` or `HealthController` |
| POST | `/api/chat` | `ChatModule` |

Use `@Controller('api/chat')` and `@Controller('api/health')` — **no** global `/api` prefix (would break existing routes).

### 3. Existing schema (no new tables)

**`products`**

| Column | Type | Notes |
|--------|------|-------|
| `id` | INT PK | |
| `name` | VARCHAR(255) | NOT NULL |
| `description` | TEXT | nullable |
| `price` | DECIMAL(10,2) | NOT NULL |
| `sku` | VARCHAR(50) | UNIQUE |
| `created_at` | TIMESTAMP | |

**`orders`**

| Column | Type | Notes |
|--------|------|-------|
| `id` | INT PK | Order identifier (e.g. "order 3") |
| `product_id` | INT FK → products.id | NOT NULL |
| `quantity` | INT | default 1 |
| `total_amount` | DECIMAL(10,2) | NOT NULL |
| `status` | ENUM('pending','processing','shipped','delivered','cancelled') | NOT NULL |
| `created_at` | TIMESTAMP | Order date proxy |

### 4. LLM schema context (`src/chat/schema-context.ts`)

Fixed description of both tables, `status` enum values, and example JOIN:

```sql
SELECT o.id, o.status, o.total_amount, o.quantity, o.created_at,
       p.name AS product_name, p.sku
FROM orders o
JOIN products p ON o.product_id = p.id
WHERE o.id = 3;
```

### 5. Seed data

Expand **`src/seed/seed.ts`** to 20+ orders with varied statuses and dates. Run via existing `npm run seed` (idempotent).

### 6. Read-only DB user

```sql
GRANT SELECT ON test.orders TO 'chat_readonly'@'%';
GRANT SELECT ON test.products TO 'chat_readonly'@'%';
```

Chat module uses `CHAT_DB_USERNAME` / `CHAT_DB_PASSWORD` (readonly user). TypeORM keeps using `DB_USERNAME` / `DB_PASSWORD` from `.env`.

Document in `db/readonly-user.sql` or README.

### 7. SQL safety rules

- `SELECT` only; single statement
- Whitelist: `orders`, `products` (JOINs allowed)
- Auto-append `LIMIT 50` if missing
- 5s query timeout

### 8. NestJS module layout

```
src/chat/
  chat.module.ts
  chat.controller.ts       # POST /api/chat
  chat.service.ts          # orchestrator
  chat-db.service.ts       # mysql2 readonly pool
  schema-context.ts
  sql-validator.ts
  query-executor.ts
  dto/
    chat-request.dto.ts
src/health/
  health.controller.ts     # GET /api/health  (or colocate in chat module)
```

Register `ChatModule` in `AppModule`.

### 9. Environment (root `.env`)

| Variable | Purpose |
|----------|---------|
| `DB_HOST`, `DB_PORT`, `DB_DATABASE` | Shared |
| `DB_USERNAME`, `DB_PASSWORD` | TypeORM (existing) |
| `CHAT_DB_USERNAME`, `CHAT_DB_PASSWORD` | Read-only pool for chat SQL |
| `OPENAI_API_KEY` | OpenAI |
| `PORT` | `3000` (default) |

Add vars to `.env.example` at repo root.

### 10. Chat request flow

1. `POST /api/chat` with `{ message, messages? }`
2. Schema context + history → OpenAI generates `SELECT`
3. Validate → execute via readonly pool (5s, LIMIT 50)
4. Ground answer in row JSON; stream tokens
5. Decline off-topic and write requests

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| LLM invalid SQL | Validate; friendly error; optional retry |
| Small seed dataset | Expand seed to 20+ orders |
| Two DB connections in one app | Separate readonly credentials; document in README |
| Hallucination | Strict system prompt; cite order id / SKU |

## Migration Plan

1. Expand seed; run `npm run seed`
2. Create readonly MySQL user
3. Add `ChatModule`; verify `GET /api/health` on :3000
4. Implement `POST /api/chat` with streaming
5. Curl verify on `localhost:3000`
6. _(Follow-up)_ Wire React Native `chat-ui` to `http://localhost:3000/api/chat`

**Rollback:** Remove `ChatModule`; drop readonly user.

## Open Questions

- Colocate `GET /api/health` in `ChatModule` vs separate `HealthModule`?
- Expand seed now or after first curl tests?
