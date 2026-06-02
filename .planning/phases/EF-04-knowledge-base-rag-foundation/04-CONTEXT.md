# Phase 4: Knowledge Base & RAG Foundation - Context

**Gathered:** 2026-06-02
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 4 establishes the core RAG (Retrieval-Augmented Generation) ingestion and similarity search foundation for **EngageFlow**. It builds a dedicated backend microservice `knowledge-service` that handles secure document uploads (PDF, TXT, DOCX), parses them into logical text chunks, generates vector embeddings using OpenAI `text-embedding-3-small`, and persists them in PostgreSQL using the `pgvector` extension. In addition, it exposes a secure multi-tenant REST API for semantic search to serve retrieval contexts.

</domain>

<decisions>
## Implementation Decisions

### Chunking Strategy
- **D-01 (Fixed-size overlapping chunks):** Uploaded documents will be parsed and split into logical chunks of approximately **500 tokens** (around 1000–1500 characters) with a **100-token overlap** (around 200 characters) to preserve contextual boundaries across chunk splits.
- **D-02 (Newline-aware splitting):** The chunking logic will prefer splitting text at sentence boundaries or double newlines to maintain coherent text semantics and avoid truncated words.

### Vector Search & Scoring
- **D-03 (Cosine Similarity):** pgvector will be configured to use **Cosine Distance (`<=>`)** for index creation and semantic similarity search queries, mapping to a similarity score of `1 - distance`.
- **D-04 (Similarity Threshold & Top-K):** Set a default search threshold of **0.7** to ignore low-quality matches and prevent hallucination. Similarity searches will return the **top 3 to 5 (default K=3)** most relevant chunks.

### Multi-Tenant Isolation
- **D-05 (Programmatic SQL tenant_id Isolation):** To strictly enforce tenant boundaries, every pgvector table must have a `tenant_id` UUID column. Every JPA or SQL vector search query must explicitly filter results using a `WHERE tenant_id = :tenantId` clause. Database Row-Level Security (RLS) is not required.

### Document Parsing
- **D-06 (Lightweight Java Parsing Libraries):** Instead of introducing a heavy external parser like Apache Tika, the service will directly use **Apache PDFBox** for parsing PDFs and **Apache POI** for DOCX/DOC files to extract plain text. TXT files will be read directly as raw text.

### the agent's Discretion
- Since the user opted to skip the interactive discussion and use default specifications, the agent has full discretion to design the database indexes, exact JPA entity structures, Spring Boot validation schemas, and service-to-service REST integration patterns.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Core Platform Standards
- `.agents/AGENTS.md` — Central engineering rules, tenant isolation, and microservices boundary constraints.
- `docs/standards/backend-standards.md` — Java 21, Spring Boot 3, Hexagonal Architecture, validation and error specifications.
- `docs/standards/frontend-standards.md` — Frontend coding guidelines.
- `docs/architecture/architecture.md` — System architecture and call stream pipeline flow.

### Milestone & Ingestion Configurations
- `.planning/REQUIREMENTS.md` — Complete requirements checklist for Milestone v2.0 (AI Intelligence Layer).
- `.planning/ROADMAP.md` — Milestone execution phases and success criteria.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `shared-kernel` (under `services/shared/shared-kernel`): Reuses multi-tenant abstractions such as `TenantId`, `TenantContext`, and shared event envelop structures to ensure operational isolation.
- `ai-summary-service` (under `services/ai-summary-service`): Provides a reference implementation of a Spring Boot microservice structured under hexagonal architecture, utilizing JPA repositories, database migrations, and Kafka event broadcasting.

### Established Patterns
- **Hexagonal Architecture:** All services conform strictly to explicit packaging boundaries: `domain`, `application/port/in`, `application/port/out`, `application/usecase`, `adapter/in/rest`, `adapter/out/persistence`, and `config`.
- **Composite Unique Keys:** Composite index constraint on `(tenant_id, id)` or `(tenant_id, session_id)` in database tables to guarantee multi-tenant integrity.

### Integration Points
- **PostgreSQL pgvector extension:** Hook `pgvector` into the PostgreSQL server using the Docker Compose setup.
- **REST Endpoints:** The `knowledge-service` will run on a dedicated local port (e.g., `8086`) and publish API contracts to the gateway.

</code_context>

<specifics>
## Specific Ideas

- The user skipped the interactive scoping, meaning standard robust defaults have been applied for RAG pipeline settings (Cosine similarity, 500-token chunks with 100-token overlap, PDFBox/POI parsing).
- Local tests should run with Testcontainers to verify vector storage and similarity searches.

</specifics>

<deferred>
## Deferred Ideas

- Self-hosted embedding models are deferred. Current architecture uses the OpenAI Embeddings API.
- Integration of semantic search with the AI Orchestrator is deferred to Phase 6.

</deferred>

---

*Phase: EF-04-knowledge-base-rag-foundation*
*Context gathered: 2026-06-02*
