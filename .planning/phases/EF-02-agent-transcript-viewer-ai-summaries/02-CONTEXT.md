---
phase: "02"
name: "agent-transcript-viewer-ai-summaries"
created: 2026-06-02
---

# Phase 2: Agent Transcript Viewer & AI Summaries - Context

## Domain Boundary

Phase 2 connects operational transcript ingestion with the workforce workspace and structured intelligence layers. It introduces keyword search, timing visual indicators, and Blob-based TXT/JSON transcript export download features inside the React `agent-dashboard`'s Transcript Panel. On the backend, it establishes a dedicated `ai-summary-service` microservice to ingest transcripts of completed sessions, extract structured JSON summaries (primary issue classification, call sentiments, actionable todo lists, and follow-up flags), and store them in PostgreSQL relational tables.

---

## Implementation Decisions

### Frontend Transcript Panel
- Add an in-memory `searchQuery` state inside the `TranscriptPanel.tsx` component.
- Highlight matching letters inside speech bubbles using standard React render elements wrapped in `<mark>` nodes to ensure XSS safety.
- Expose TXT and JSON download buttons in the panel header, generating local file downloads using browser Blob APIs.

### AI Summary Microservice
- Create independent Spring Boot 3 / Java 21 service under `services/ai-summary-service` following clean Hexagonal Architecture layers.
- Expose REST endpoints:
  - `POST /api/v1/sessions/{id}/summary/generate` -> Generates the post-call summary using the session's finalized transcript.
  - `GET /api/v1/sessions/{id}/summary` -> Retrieves the summary.
- Apply composite unique indexing on `(tenant_id, session_id)` in the `ai_summaries` table to guarantee that each call session has exactly one unique summary record.

---

## Canonical References

### Core Platform Standards
- `.agents/AGENTS.md` — central engineering rules and tenant isolation guidelines.
- `docs/standards/backend-standards.md` — Java 21, Spring Boot, Hexagonal Architecture, validation and error specifications.
- `docs/standards/frontend-standards.md` — React and design patterns.

### Local Development Setup
- `docker-compose.yml` — postgres, minio, and tracer port definitions.
