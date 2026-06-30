## Context

The project is a fresh NestJS 11 application with a default `AppModule`, no ORM, and no domain modules. The user has configured local MySQL in `.env`:

| Variable | Value |
|----------|-------|
| `DB_CONNECTION` | mysql |
| `DB_HOST` | 127.0.0.1 |
| `DB_PORT` | 8000 |
| `DB_DATABASE` | test |
| `DB_USERNAME` | root |
| `DB_PASSWORD` | *(set in .env)* |

The goal is to add `products` and `orders` tables with dummy data and expose read-only GET endpoints for local testing.

## Goals / Non-Goals

**Goals:**

- Connect NestJS to MySQL using existing `.env` configuration.
- Define `products` and `orders` entities with a foreign-key relationship.
- Provide a repeatable way to create tables and seed dummy data locally.
- Expose `GET /products` and `GET /orders` returning JSON arrays.

**Non-Goals:**

- Write/update/delete endpoints for products or orders.
- Authentication, authorization, or pagination.
- Production deployment or migration rollback automation.
- Replacing or removing the existing default `AppController` hello endpoint.

## Decisions

### 1. Use TypeORM with `@nestjs/typeorm`

**Choice:** `@nestjs/typeorm`, `typeorm`, and `mysql2`.

**Rationale:** Standard NestJS stack for MySQL; entity decorators map cleanly to tables; `synchronize: true` is acceptable for local dev seeding (see risk below).

**Alternatives considered:**
- **Prisma** — excellent DX but adds a new schema layer and code-gen step; heavier for a small read-only API.
- **Raw `mysql2` queries** — fewer dependencies but more boilerplate and no entity mapping.

### 2. Module layout

```
src/
  database/
    database.module.ts      # TypeORM root config from env
  products/
    product.entity.ts
    products.module.ts
    products.service.ts
    products.controller.ts
  orders/
    order.entity.ts
    orders.module.ts
    orders.service.ts
    orders.controller.ts
  seed/
    seed.ts                 # Standalone script to insert dummy rows
```

Each domain gets its own NestJS module following conventional structure. `DatabaseModule` (or inline `TypeOrmModule.forRoot` in `AppModule`) reads connection settings from environment variables.

### 3. Schema design

**`products`**

| Column | Type | Notes |
|--------|------|-------|
| `id` | INT PK AUTO_INCREMENT | |
| `name` | VARCHAR(255) | NOT NULL |
| `description` | TEXT | nullable |
| `price` | DECIMAL(10,2) | NOT NULL |
| `sku` | VARCHAR(50) | UNIQUE, NOT NULL |
| `created_at` | TIMESTAMP | default NOW |

**`orders`**

| Column | Type | Notes |
|--------|------|-------|
| `id` | INT PK AUTO_INCREMENT | |
| `product_id` | INT FK → products.id | NOT NULL |
| `quantity` | INT | NOT NULL, default 1 |
| `total_amount` | DECIMAL(10,2) | NOT NULL |
| `status` | ENUM('pending','processing','shipped','delivered','cancelled') | NOT NULL |
| `created_at` | TIMESTAMP | default NOW |

TypeORM entity column names use snake_case in DB and camelCase in API responses via `@Column({ name: '...' })` or serialization.

### 4. Seeding strategy

**Choice:** A standalone `npm run seed` script using TypeORM `DataSource` that:

1. Ensures tables exist (via `synchronize: true` on first run, or explicit sync in seed script).
2. Skips insert if products already exist (idempotent check by count).
3. Inserts 5+ products, then 5+ orders referencing those products.

**Rationale:** Simple, no extra migration tool required for local dev; user can re-run safely.

**Alternatives considered:**
- **SQL migration files** — better for production but overkill for initial dummy data setup.
- **Seed on app bootstrap** — couples startup to data mutation; rejected.

### 5. API response shape

- `GET /products` → `Product[]` with camelCase fields.
- `GET /orders` → `Order[]` with camelCase fields; service joins product to attach `productName` and `productSku` optionally.

No global prefix (e.g. `/api`) unless already configured — routes are `/products` and `/orders` at root.

### 6. Environment loading

**Choice:** `@nestjs/config` with `ConfigModule.forRoot({ isGlobal: true })` to load `.env`.

**Rationale:** NestJS-native; keeps credentials out of source code.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| `synchronize: true` can alter/drop schema in dev | Document that it is dev-only; disable in production config |
| Non-standard MySQL port (8000) | Read `DB_PORT` from env; no hardcoding |
| Seed duplicates on partial failure | Idempotent seed checks row count before inserting |
| No pagination on list endpoints | Acceptable for dummy data scope; note as future work |

## Migration Plan

1. Install dependencies (`@nestjs/typeorm`, `typeorm`, `mysql2`, `@nestjs/config`).
2. Add entities and modules; wire `AppModule`.
3. Run app once (or seed script) to create tables via synchronize.
4. Run `npm run seed` to populate dummy data.
5. Verify with `curl http://localhost:3000/products` and `curl http://localhost:3000/orders`.

**Rollback:** Drop `products` and `orders` tables in MySQL; revert code changes.

## Open Questions

- None blocking — all requirements are read-only list endpoints with local dummy data.
