## ADDED Requirements

### Requirement: Chat API endpoint

The system SHALL expose chat and health endpoints on the NestJS server (default port 3000).

#### Scenario: Successful chat request

- **WHEN** a client sends `POST http://localhost:3000/api/chat` with a message and optional conversation history
- **THEN** the NestJS server orchestrates OpenAI and MySQL access
- **AND** returns a streamed or complete assistant reply

#### Scenario: Health check

- **WHEN** a client sends `GET http://localhost:3000/api/health`
- **THEN** the server returns status indicating app and database connectivity

#### Scenario: Invalid request

- **WHEN** the request body is missing a message or is malformed
- **THEN** the server returns a 400 error with a clear error message

### Requirement: OpenAI orchestration

The system SHALL use the OpenAI API on the server with credentials stored in environment variables, not in the mobile app.

#### Scenario: API key configured

- **WHEN** `OPENAI_API_KEY` is set on the server
- **THEN** the server can call OpenAI to generate responses

#### Scenario: API key missing

- **WHEN** `OPENAI_API_KEY` is not configured
- **THEN** the server returns a 503 or configuration error
- **AND** does not expose secret values in the response

### Requirement: MySQL connectivity

The system SHALL connect to a MySQL database containing order records using server-side connection settings.

#### Scenario: Database available

- **WHEN** MySQL is reachable with valid credentials (same database as the NestJS app)
- **THEN** the server can execute read-only queries against the `orders` and `products` tables

#### Scenario: Database unavailable

- **WHEN** MySQL connection fails
- **THEN** the server returns an error to the client
- **AND** logs the failure server-side without leaking credentials

### Requirement: Validated read-only SQL

The system SHALL validate AI-generated SQL before execution to prevent destructive or unbounded queries.

#### Scenario: Allowed SELECT query

- **WHEN** the generated SQL is a single read-only SELECT against `orders` and/or `products` (JOINs allowed)
- **THEN** the server executes it with a row limit and timeout

#### Scenario: Disallowed SQL

- **WHEN** the generated SQL contains write operations, multiple statements, or references tables other than `orders` and `products`
- **THEN** the server rejects the query
- **AND** returns a safe error without executing it

### Requirement: Grounding context injection

The system SHALL pass retrieved MySQL rows to OpenAI as context with instructions to answer only from that data.

#### Scenario: Query results included

- **WHEN** order rows are fetched for a user question
- **THEN** those rows are included in the model context before answer generation
- **AND** the system prompt requires grounded, concise replies

### Requirement: Streaming responses

The system SHALL support streaming assistant tokens to the mobile client for responsive UX.

#### Scenario: Stream in progress

- **WHEN** the assistant is generating a response
- **THEN** the server streams partial text to the client as tokens arrive

#### Scenario: Stream complete

- **WHEN** generation finishes
- **THEN** the server signals completion to the client

### Requirement: Single-server API surface

The system SHALL serve chat endpoints on the same NestJS process and port as existing product and order list routes.

#### Scenario: Client base URL

- **WHEN** the mobile app or curl client targets the backend
- **THEN** chat uses `http://localhost:3000/api/chat` without a separate server or port
- **AND** existing `GET /products` and `GET /orders` remain available on the same host and port
