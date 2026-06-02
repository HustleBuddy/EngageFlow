# Phase 4: Knowledge Base & RAG Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-02
**Phase:** 04-knowledge-base-rag-foundation
**Areas discussed:** Chunking Strategy, Vector Search & similarity, Multi-Tenant Isolation, Document Parsing

---

## Interactive Scope Scoping

The user ran the discuss-phase command and clarified the provider question. For the remaining fine-grained implementation decisions, the user skipped the interactive question, selecting to defer choices to the agent. Solid, industry-standard configurations and conventions were mapped accordingly as the defaults.

## Chunking Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Option 1 | Fixed-character chunks (e.g. 500-token / 1000-character blocks with 100-token overlap) | ✓ |
| Option 2 | Semantic sentence chunking | |

**User's choice:** Skipped (Defaulted to Option 1: Fixed-character chunks with overlap for simplicity and robust overlap control).
**Notes:** 500-token chunks with 100-token overlap ensure optimal context density and prevent truncation issues at splits.

---

## Vector Search & Similarity

| Option | Description | Selected |
|--------|-------------|----------|
| Option 1 | Cosine Similarity metric on pgvector with 0.7+ minimum score and top-3 chunks | ✓ |
| Option 2 | Euclidean / L2 Distance with dynamic similarity scoring | |

**User's choice:** Skipped (Defaulted to Option 1: Cosine distance `<=>` matching `text-embedding-3-small` recommendations).
**Notes:** Score threshold 0.7+ effectively prevents low-quality matching and hallucination in LLM prompts.

---

## Multi-Tenant Isolation

| Option | Description | Selected |
|--------|-------------|----------|
| Option 1 | Explicit tenant_id SQL WHERE clauses | ✓ |
| Option 2 | Row-Level Security (RLS) on PostgreSQL | |

**User's choice:** Skipped (Defaulted to Option 1: Programmatic SQL filters).
**Notes:** Consistent with other active EngageFlow services, ensuring codebase patterns remain uniform.

---

## Document Parsing

| Option | Description | Selected |
|--------|-------------|----------|
| Option 1 | Standard Java parsers (Apache PDFBox, Apache POI) | ✓ |
| Option 2 | Dynamic parser agent or heavy Apache Tika setup | |

**User's choice:** Skipped (Defaulted to Option 1: Lightweight Java libraries PDFBox/POI).
**Notes:** Reuses standard dependencies and maintains light memory consumption.

---

## the agent's Discretion

Standard configurations were mapped automatically. The agent has full flexibility to design JPA entities, flyway database migration tables, and mock integration endpoints.

## Deferred Ideas

- Full downstream CRM/ticketing synchronization is deferred to future milestones.
- Dynamic multi-model routing abstraction is deferred to future milestones.
