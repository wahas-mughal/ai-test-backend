## ADDED Requirements

### Requirement: Natural-language order and product questions

The system SHALL accept user questions in natural language about order and product records stored in the shared MySQL database.

#### Scenario: Ask about a specific order

- **WHEN** the user asks "What is the status of order 3?"
- **THEN** the system retrieves matching order rows from MySQL (optionally joined with product fields)
- **AND** returns a concise answer using only retrieved order and product fields

#### Scenario: Ask an aggregate order question

- **WHEN** the user asks "How many orders are shipped?"
- **THEN** the system runs a read-only query against order data
- **AND** returns a short numeric or summary answer grounded in query results

#### Scenario: Ask about product in an order

- **WHEN** the user asks "What product is in order 2?" or "Which orders include SKU WM-001?"
- **THEN** the system runs a read-only query joining `orders` and `products`
- **AND** returns a concise answer using product name, SKU, and order fields

### Requirement: Grounded answers only

The system SHALL answer using only data retrieved from MySQL for the current request and SHALL NOT present general knowledge as order facts.

#### Scenario: Data found

- **WHEN** relevant order or product rows are retrieved for the question
- **THEN** the assistant response references only those fields (e.g. status, total_amount, quantity, created_at, product name, SKU)
- **AND** the response is kept short and factual

#### Scenario: No matching data

- **WHEN** no rows match the user's question
- **THEN** the system responds that the information is not available in the order database
- **AND** does not invent order or product details

#### Scenario: Off-topic question

- **WHEN** the user asks a question unrelated to orders or products (e.g. general trivia)
- **THEN** the system declines and states it can only answer questions about order and product data

### Requirement: Short-form order and product fields

The system SHALL support questions over the existing schema attributes suitable for chat replies.

#### Scenario: Supported field types

- **WHEN** records include order id, status, total_amount, quantity, created_at, product name, SKU, description, and price
- **THEN** the system can answer questions referencing those fields
- **AND** responses remain brief (one to a few sentences unless the user asks for a list)

### Requirement: Read-only data access

The system SHALL use read-only database access for AI-driven queries and SHALL NOT modify order or product data through chat.

#### Scenario: User requests a change

- **WHEN** the user asks to cancel or update an order via chat
- **THEN** the system explains that chat is read-only
- **AND** does not execute INSERT, UPDATE, or DELETE statements
