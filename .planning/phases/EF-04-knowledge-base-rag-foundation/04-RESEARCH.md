# Phase 4 Research: Knowledge Base & RAG Foundation

**Phase:** 04 - Knowledge Base & RAG Foundation
**Generated:** 2026-06-02
**Status:** Ready for planning

## RESEARCH COMPLETE

## Implementation Approach

Phase 4 should introduce a dedicated `knowledge-service` Spring Boot module under `services/knowledge-service`, following the same clean hexagonal structure used by `ai-summary-service`, `transcript-service`, and `analytics-service`. The service owns knowledge document metadata, source object storage references, chunk metadata, embeddings, and tenant-scoped semantic retrieval. It should not expose AI prompt orchestration; Phase 6 will consume this service through a REST or internal client boundary.

The current platform already has PostgreSQL, MinIO, gateway routing, tenant context propagation, shared kernel types, observability filters, and service module patterns. The most reliable path is to reuse those directly:

- Add `knowledge-service` to `services/pom.xml`.
- Run on the next available backend port, `8087`.
- Route `/kb/**` through `api-gateway` before the session route.
- Store source files in existing MinIO bucket `cx-knowledge`.
- Store document and chunk metadata in PostgreSQL, with `tenant_id` on every tenant-scoped table.
- Enable pgvector in the knowledge migration with `CREATE EXTENSION IF NOT EXISTS vector`.

## Data Model

Use PostgreSQL as the source of truth. pgvector is an extension of the same database, not a separate authority.

Recommended tables:

- `knowledge_documents`
  - `id UUID PRIMARY KEY`
  - `tenant_id UUID NOT NULL`
  - `title TEXT NOT NULL`
  - `filename TEXT NOT NULL`
  - `content_type TEXT NOT NULL`
  - `object_key TEXT NOT NULL`
  - `status VARCHAR(32) NOT NULL`
  - `audience VARCHAR(64)`
  - `section_hint TEXT`
  - `chunk_count INTEGER NOT NULL DEFAULT 0`
  - `created_at TIMESTAMPTZ NOT NULL`
  - `updated_at TIMESTAMPTZ NOT NULL`
- `knowledge_chunks`
  - `id UUID PRIMARY KEY`
  - `tenant_id UUID NOT NULL`
  - `document_id UUID NOT NULL`
  - `chunk_index INTEGER NOT NULL`
  - `content TEXT NOT NULL`
  - `section TEXT`
  - `audience VARCHAR(64)`
  - `token_count INTEGER NOT NULL`
  - `embedding vector(1536)`
  - `embedding_model VARCHAR(128)`
  - `created_at TIMESTAMPTZ NOT NULL`
  - `updated_at TIMESTAMPTZ NOT NULL`

Indexes should include:

- `(tenant_id, status)` on documents.
- `(tenant_id, document_id, chunk_index)` unique on chunks.
- vector cosine index on `knowledge_chunks.embedding` once embeddings are present.

## Parsing and Chunking

The CONTEXT.md decisions should drive the implementation:

- D-01: approximately 500-token chunks with 100-token overlap.
- D-02: prefer sentence boundaries or double newlines.
- D-06: use PDFBox for PDF, Apache POI for DOCX/DOC, raw text for TXT.

The service can approximate token counts with word/character heuristics initially, but the chunker must preserve the configured chunk size and overlap as explicit configuration fields. Chunking should return ordered chunks with section/audience metadata copied from the document request when no richer section inference exists.

## Embeddings and Search

Use OpenAI `text-embedding-3-small` for 1536-dimensional embeddings. Keep the embedding client behind an outbound port, for example `EmbeddingClientPort`, so tests can use a deterministic fake and later phases can replace providers without leaking vendor code into application use cases.

Search must follow D-03 through D-05:

- Use cosine distance `<=>`.
- Convert distance to similarity as `1 - distance`.
- Default threshold is `0.7`.
- Default top K is `3`, with validation allowing 1 through 5.
- Every query includes `WHERE tenant_id = :tenantId`.
- Search only ACTIVE document chunks unless the endpoint explicitly requests another lifecycle state.

## API Shape

Expose:

- `POST /kb/documents`
  - multipart file upload
  - metadata fields: title, audience, section
  - creates document as PENDING, parses/chunks, then marks ACTIVE after chunks are stored
- `GET /kb/documents`
  - lists tenant documents and status lifecycle
- `POST /kb/search`
  - accepts `query`, optional `topK`, optional `threshold`, optional `audience`
  - returns ranked chunks with document ID, document title, section, audience, chunk ID, score, and snippet

Because gateway routes currently use `/api/v1/**`, executor should decide whether to expose both `/kb/**` internally and gateway-compatible `/api/v1/kb/**`, or to standardize the gateway route while keeping controller names aligned with the roadmap. The requirement text names `/kb/*`; the plan should preserve that visible API.

## Testing Strategy

Required tests:

- Chunker unit tests for overlap, paragraph/sentence boundaries, and no truncated words.
- Parser adapter tests using small TXT fixtures and mocked PDF/DOCX extraction where needed.
- Domain tests for document lifecycle transitions: PENDING -> PROCESSING -> ACTIVE, plus failure path.
- Controller tests for tenant context use and request validation.
- Persistence tests or repository tests proving Tenant A search never returns Tenant B chunks.
- Embedding/search adapter tests using deterministic vectors. If pgvector Testcontainers is unavailable in the current image, use repository-level query tests guarded by local setup notes and keep unit coverage strict.

## Risks and Mitigations

- **pgvector availability in local PostgreSQL image:** plain `postgres:16-alpine` does not ship pgvector by default. Plan 04-01 must update Docker Compose to use an image with pgvector support or add an init path that installs the extension.
- **Migration ordering:** create final tables, vector columns, and tenant indexes in the first knowledge migration to avoid editing already-applied migrations in plan 04-02.
- **LLM provider secrets:** OpenAI API keys must be read from environment variables, never committed.
- **Large uploads:** enforce file size and content type validation at the controller boundary.
- **Tenant leakage:** every REST, persistence, object storage key, vector search, log, and result DTO must carry or filter by tenant ID.

## Recommended Plan Split

1. **04-01 Knowledge Service Ingestion Foundation**
   - module, dependencies, Docker/gateway wiring, pgvector schema, source storage, upload/list endpoints, document parser, chunker, lifecycle tests.

2. **04-02 Embeddings, Semantic Search, and Citations**
   - OpenAI embedding port/adapter, embedding orchestration, pgvector writes, semantic search query, citation DTOs, tenant isolation verification.

