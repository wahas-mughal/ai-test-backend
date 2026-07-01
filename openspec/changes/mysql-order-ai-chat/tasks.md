## 1. Database setup

- [ ] 1.1 Document shared MySQL config in root `.env` (`DB_*` vars) used by NestJS TypeORM and chat readonly pool
- [ ] 1.2 Expand `src/seed/seed.ts` to 20+ orders with varied statuses and `created_at` dates (idempotent skip-if-seeded)
- [ ] 1.3 Add `db/readonly-user.sql` (or README steps) for read-only MySQL user with `SELECT` on `orders` and `products`
- [ ] 1.4 Run `npm run seed` and confirm rows in `products` and `orders`

## 2. NestJS chat module scaffold

- [ ] 2.1 Install `ai`, `@ai-sdk/openai`, and `mysql2` in root `package.json`
- [ ] 2.2 Add `OPENAI_API_KEY`, `CHAT_DB_USERNAME`, `CHAT_DB_PASSWORD` to `.env.example`
- [ ] 2.3 Create `ChatModule` with `chat-db.service.ts` (mysql2 readonly pool from env)
- [ ] 2.4 Implement `GET /api/health` on NestJS :3000 (server + DB connectivity)
- [ ] 2.5 Register `ChatModule` in `AppModule`; document `npm run start:dev` as the single server entrypoint

## 3. SQL generation and safety

- [ ] 3.1 Create `src/chat/schema-context.ts` describing `products` and `orders` (columns, FK, status enum, example JOIN)
- [ ] 3.2 Implement `sql-validator.ts`: SELECT-only, single statement, whitelist `orders` and `products`, auto-LIMIT, reject writes
- [ ] 3.3 Implement `query-executor.ts` with 5s timeout and max 50 rows
- [ ] 3.4 Add unit tests or manual test cases for valid/invalid SQL (including JOINs)

## 4. OpenAI orchestration

- [ ] 4.1 Implement `chat.service.ts` orchestrator: message → SQL → execute → grounded context
- [ ] 4.2 Add system prompt: short answers, order/product-data-only, "not in your orders" fallback
- [ ] 4.3 Decline off-topic questions unrelated to orders/products
- [ ] 4.4 Decline read-only when user asks to modify orders

## 5. Chat API endpoint

- [ ] 5.1 Implement `POST /api/chat` on NestJS :3000 accepting `{ message, messages? }`
- [ ] 5.2 Return streaming response (SSE or chunked) compatible with React Native fetch
- [ ] 5.3 Map OpenAI and MySQL errors to safe HTTP status codes and client-friendly messages
- [ ] 5.4 Verify with curl against `http://localhost:3000/api/chat`: order by id, aggregate by status, product/SKU JOIN, no-match, off-topic
