## ADDED Requirements

### Requirement: Orders table exists with seed data

The system SHALL persist orders in a MySQL `orders` table and populate it with dummy records for local development.

Each order record MUST include at minimum: `id`, `product_id` (foreign key to `products.id`), `quantity`, `total_amount`, `status`, and `created_at`.

The seed process MUST insert at least five orders referencing existing products when run against an empty database.

#### Scenario: Seed inserts dummy orders linked to products

- **WHEN** the database seed/setup script runs after products are seeded
- **THEN** at least five order rows exist with valid `product_id` references and non-null quantity, total_amount, and status values

### Requirement: List all orders via GET /orders

The system SHALL expose `GET /orders` that returns all orders from the database as JSON.

Each order object in the response MUST include `id`, `productId`, `quantity`, `totalAmount`, `status`, and `createdAt`.

The response MAY include nested product summary fields (`productName`, `productSku`) for convenience.

#### Scenario: Successful order listing

- **WHEN** a client sends `GET /orders` and orders exist in the database
- **THEN** the response status is 200 and the body is a JSON array of all orders

#### Scenario: Empty order list

- **WHEN** a client sends `GET /orders` and no orders exist in the database
- **THEN** the response status is 200 and the body is an empty JSON array
