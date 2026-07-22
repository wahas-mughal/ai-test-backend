## ADDED Requirements

### Requirement: Query embedding via Ollama

The system SHALL embed the user's natural-language question using the configured Ollama embedding model (`OLLAMA_EMBED_MODEL`) — the same model used during ingestion.

#### Scenario: Embed user question

- **WHEN** a chat message is received for RAG processing
- **THEN** the system calls Ollama `/api/embeddings` and produces a query vector for similarity search

### Requirement: Semantic chunk retrieval

The system SHALL retrieve the top-k most similar chunks from the vector store (default k=5) and filter results below a configurable minimum similarity score.

#### Scenario: Relevant chunks found

- **WHEN** the vector store contains chunks related to the user's question
- **THEN** the system returns up to k chunks ordered by similarity score

#### Scenario: No relevant chunks

- **WHEN** no chunks meet the minimum similarity threshold
- **THEN** the system returns an empty retrieval set and the chat layer handles the no-context case

### Requirement: Context assembly for LLM

The system SHALL assemble retrieved chunks into a structured context block including source titles and snippets for inclusion in the LLM prompt.

#### Scenario: Build prompt context

- **WHEN** retrieval returns one or more chunks
- **THEN** the system formats a context string with labeled sources suitable for the chat prompt template

### Requirement: LLM generation via Ollama

The system SHALL generate assistant replies by calling the configured Ollama chat model (`OLLAMA_CHAT_MODEL`) with the assembled RAG prompt.

#### Scenario: Generate RAG reply

- **WHEN** retrieval returns context chunks and a user question is present
- **THEN** the system sends a chat completion request to Ollama and returns the model's text response

### Requirement: Source citation payload

The system SHALL produce a `sources` array (title, sourceType, snippet, score) alongside the generated answer for each RAG-backed reply.

#### Scenario: Reply includes citations

- **WHEN** the assistant message is generated with retrieved context
- **THEN** the response includes a `sources` array matching the chunks used, including `sourceType` (`file`, `product`, or `order`)
