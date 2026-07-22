## ADDED Requirements

### Requirement: Document ingestion from knowledge directory

The system SHALL read supported text documents (markdown and plain text) from a configurable `knowledge/` directory and prepare them for embedding.

#### Scenario: Ingest markdown files

- **WHEN** an administrator triggers ingestion and the knowledge directory contains `.md` files
- **THEN** the system processes each file and records document metadata in MySQL

#### Scenario: Skip unchanged documents

- **WHEN** a document's content hash matches the last indexed hash
- **THEN** the system skips re-embedding that document

### Requirement: Text chunking

The system SHALL split document content into chunks with a configurable maximum size and overlap before embedding.

#### Scenario: Chunk long document

- **WHEN** a document exceeds the configured chunk size
- **THEN** the system creates multiple chunks with preserved overlap and sequential chunk indices

### Requirement: Embedding and vector upsert via Ollama

The system SHALL generate embeddings for each chunk using the configured Ollama embedding model and upsert them into the vector store with metadata including `documentId`, `source`, `sourceType`, `title`, and `chunkIndex`.

#### Scenario: Successful upsert

- **WHEN** chunking completes for a document
- **THEN** all chunks are embedded and stored in the vector collection

### Requirement: Products and orders ingestion

The system SHALL export all products and orders from MySQL into indexable text, chunk them, and upsert embeddings alongside file-based knowledge in the same vector collection.

#### Scenario: Ingest product catalog

- **WHEN** ingestion runs and the products table contains records
- **THEN** each product is serialized (name, SKU, description, price) and indexed with `sourceType: product`

#### Scenario: Ingest orders with product context

- **WHEN** ingestion runs and the orders table contains records
- **THEN** each order is serialized with product name, quantity, status, total, and date, indexed with `sourceType: order`

#### Scenario: Skip unchanged DB records

- **WHEN** a product or order serialization hash matches the last indexed hash
- **THEN** the system skips re-embedding that record

### Requirement: Admin-triggered re-index

The system SHALL expose a protected endpoint or CLI command to trigger a full or incremental re-index of files, products, and orders.

#### Scenario: Admin triggers re-index

- **WHEN** an admin or dev flag enables the ingest endpoint
- **THEN** the system runs ingestion across all source types and returns a summary with counts per source type and total chunks indexed
