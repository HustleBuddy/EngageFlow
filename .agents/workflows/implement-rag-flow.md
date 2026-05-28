# Workflow: Implement RAG Flow

## Purpose

Implement knowledge ingestion or retrieval features for EngageFlow AI without cross-tenant leakage, uncited answers, or unvalidated model output.

## Prerequisites

- Read `docs/architecture/ai-engineering.md`.
- Identify whether work belongs to Knowledge Service, AI Orchestrator, frontend, or all three.
- Confirm tenant policy for uploaded document types and retrieval audience.

## Required Architecture Checks

- [ ] Knowledge Service owns ingestion, chunking, embeddings, metadata, retrieval, and citations.
- [ ] AI Orchestrator owns prompt assembly and model invocation.
- [ ] Vector retrieval is tenant-filtered before/during search.
- [ ] Citations are returned to downstream consumers.

## Required Coding Steps

1. Define document metadata and chunk metadata.
2. Add ingestion validation: tenant, file type, size, malware path, visibility.
3. Store source document in object storage.
4. Extract and chunk text deterministically.
5. Generate embeddings with model/version metadata.
6. Upsert vectors with tenant/status/visibility filters.
7. Implement retrieval API returning cited chunks.
8. Integrate AI prompt with retrieved context and schema validation.

## Observability Requirements

- Track ingestion duration, extraction failures, embedding failures, vector upsert failures.
- Track retrieval latency, no-result count, citation missing count.
- Trace ingestion and retrieval across object storage, DB, vector DB, and AI Orchestrator.

## Security Requirements

- Tenant isolation before vector search.
- Scan uploads before ingestion.
- Do not embed documents the tenant is not allowed to use.
- Do not expose object storage paths or unauthorized document content to clients.

## Testing Requirements

- Chunking deterministic tests.
- Metadata persistence tests.
- Tenant isolation retrieval tests.
- Citation tests.
- Prompt output validation tests.
- No live provider calls in normal CI unless explicitly gated.

## Documentation Requirements

- Document chunking strategy, embedding model, metadata, retrieval filters, and citation format.
- Update AI prompt/schema docs.

## Rollout Checklist

- [ ] Ingestion can be run tenant-by-tenant.
- [ ] Backfill/re-ingestion strategy exists.
- [ ] Retrieval dashboards are available.
- [ ] Fallback behavior for no results exists.

## Rollback Checklist

- [ ] Disable retrieval feature flag if needed.
- [ ] Stop ingestion workers safely.
- [ ] Retire new vector namespace/index if needed.

## Definition of Done

- [ ] RAG flow is tenant-scoped, cited, observable, tested, and integrated with validated AI output.

