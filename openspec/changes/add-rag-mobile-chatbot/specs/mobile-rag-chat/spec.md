## ADDED Requirements

### Requirement: Unauthenticated chat access (v1)

The system SHALL expose all `/api/v1/chat/*` endpoints without authentication in v1. Sessions are identified solely by `sessionId`; the client stores and supplies the ID.

#### Scenario: Create session without auth

- **WHEN** the client sends `POST /api/v1/chat/sessions` with no Authorization header
- **THEN** the system creates a session and returns `sessionId`, `createdAt`, and optional `title`

#### Scenario: Access session by ID

- **WHEN** the client sends a request with a valid `sessionId`
- **THEN** the system allows reading history and sending messages for that session

#### Scenario: Unknown session

- **WHEN** the client requests a session ID that does not exist
- **THEN** the system returns HTTP 404 with a structured error body

### Requirement: Chat session management

The system SHALL allow mobile clients to create chat sessions and list all sessions (unscoped in v1).

#### Scenario: Create session

- **WHEN** the client sends `POST /api/v1/chat/sessions`
- **THEN** the system creates a session and returns `sessionId`, `createdAt`, and optional `title`

#### Scenario: List sessions

- **WHEN** the client sends `GET /api/v1/chat/sessions`
- **THEN** the system returns a paginated list of all sessions ordered by most recently updated

### Requirement: Message history

The system SHALL persist and return message history for a session.

#### Scenario: Fetch history

- **WHEN** the client sends `GET /api/v1/chat/sessions/:id/messages`
- **THEN** the system returns paginated messages with `role`, `content`, `sources` (when present), and `createdAt`

### Requirement: RAG-powered message exchange

The system SHALL accept a user message, run RAG retrieval, generate an assistant reply via the LLM, persist both messages, and return the assistant response.

#### Scenario: Send message and receive reply

- **WHEN** the client sends `POST /api/v1/chat/sessions/:id/messages` with `{ "content": "..." }`
- **THEN** the system stores the user message, generates a RAG-augmented assistant reply, stores it, and returns the assistant message with `content` and `sources`

#### Scenario: Empty retrieval fallback

- **WHEN** retrieval returns no relevant chunks
- **THEN** the assistant reply informs the user that no matching knowledge was found and avoids fabricating specific facts

### Requirement: Mobile-friendly error envelope

The system SHALL return errors in a consistent JSON shape with `statusCode`, `code`, and `message` fields.

#### Scenario: Validation error

- **WHEN** the client sends an empty message body
- **THEN** the system returns HTTP 400 with the standard error envelope

### Requirement: API documentation for React Native integration

The system SHALL expose OpenAPI documentation describing chat endpoints, request/response schemas, and example payloads for the React Native team.

#### Scenario: Swagger available

- **WHEN** the mobile developer opens the Swagger UI in a non-production or enabled environment
- **THEN** all chat endpoints are documented with example payloads and no auth requirements noted for v1
