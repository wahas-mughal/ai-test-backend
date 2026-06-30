## Why

The backend is a bare NestJS scaffold with no database integration or domain data. Local MySQL is already configured via `.env`, but there is no way to read products or orders for testing or downstream consumers. We need seeded tables and read-only GET endpoints so the API can serve realistic dummy data immediately.

## What Changes

- Add MySQL connectivity to the NestJS app using existing `.env` variables (`DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).
- Create `products` and `orders` database tables with a migration or SQL setup script.
- Seed both tables with representative dummy records for local testing.
- Add `GET /products` to return all products.
- Add `GET /orders` to return all orders (optionally including related product info where useful).
- Introduce NestJS modules, services, and controllers following standard project structure.

## Capabilities

### New Capabilities

- `products-api`: Product catalog persistence (table + seed data) and a read-only HTTP API to list products.
- `orders-api`: Order persistence (table + seed data) and a read-only HTTP API to list orders.

### Modified Capabilities

- _(none — no existing specs in `openspec/specs/`)_

## Impact

- **Dependencies**: `@nestjs/typeorm`, `typeorm`, `mysql2` (or equivalent MySQL driver), plus optional migration/seed tooling.
- **Code**: New `products` and `orders` modules under `src/`, database configuration module, entity definitions, seed script or migration files.
- **Database**: New `products` and `orders` tables in the `test` database; dummy rows inserted on setup.
- **API surface**: Two new public GET routes; no breaking changes to existing endpoints.
