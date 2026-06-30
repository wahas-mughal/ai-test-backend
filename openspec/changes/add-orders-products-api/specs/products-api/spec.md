## ADDED Requirements

### Requirement: Products table exists with seed data

The system SHALL persist products in a MySQL `products` table and populate it with dummy records for local development.

Each product record MUST include at minimum: `id`, `name`, `description`, `price`, `sku`, and `created_at`.

The seed process MUST insert at least five distinct products when run against an empty database.

#### Scenario: Seed inserts dummy products

- **WHEN** the database seed/setup script runs against an empty `products` table
- **THEN** at least five product rows exist with unique SKUs and non-null names and prices

### Requirement: List all products via GET /products

The system SHALL expose `GET /products` that returns all products from the database as JSON.

The response MUST be an array of product objects containing `id`, `name`, `description`, `price`, `sku`, and `createdAt`.

#### Scenario: Successful product listing

- **WHEN** a client sends `GET /products` and products exist in the database
- **THEN** the response status is 200 and the body is a JSON array of all products

#### Scenario: Empty product catalog

- **WHEN** a client sends `GET /products` and no products exist in the database
- **THEN** the response status is 200 and the body is an empty JSON array
