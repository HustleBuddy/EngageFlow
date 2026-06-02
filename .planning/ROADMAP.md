# Roadmap: EngageFlow Phase 2

## Overview

The EngageFlow Phase 2 roadmap guides the journey from standard real-time calls to a robust, AI-assisted, event-driven customer engagement platform. It implements secure call recordings, live transcription ingestion, presentational dashboard components, LLM-based structured summarization, decoupling via Kafka events, and analytics dashboards.

## Phases

- [ ] **Phase 1: Recording & Transcription Infrastructure** - Build recording commands, MinIO storage, and live segment-level transcription.
- [ ] **Phase 2: Agent Transcript Viewer & AI Summaries** - Embed real-time transcript panels and run structured post-call summaries.
- [ ] **Phase 3: Event-Driven Kafka & Analytics Foundation** - Decouple microservices using transactional Kafka events and render metrics KPI dashboards.

## Phase Details

### Phase 1: Recording & Transcription Infrastructure
**Goal**: Capture call audio/video WebRTC streams, record MP4 files to MinIO, and stream segment-level transcripts to PostgreSQL.
**Depends on**: Nothing (first phase of Phase 2 milestone)
**Requirements**: RECD-01, RECD-02, RECD-03, RECD-04, RECD-05, TRNS-01, TRNS-02, TRNS-03, TRNS-04
**Success Criteria** (what must be TRUE):
  1. Customer or Agent can start and stop call recording via REST APIs, resulting in an MP4 upload to MinIO.
  2. Recording metadata (id, session_id, status, duration) is correctly stored in PostgreSQL.
  3. Real-time audio stream is converted to text segments via Deepgram/OpenAI APIs and saved to PostgreSQL at the segment level.
  4. Full transcript can be retrieved via `GET /sessions/{id}/transcript`.
**Plans**: 2 plans

Plans:
- [ ] 01-01: Implement `recording-service` REST endpoints, Postgres schema, and MinIO S3 upload adapter.
- [ ] 01-02: Implement `transcript-service` segment ingestion REST APIs, Deepgram API adapter, and Postgres persistence.

---

### Phase 2: Agent Transcript Viewer & AI Summaries
**Goal**: Render real-time transcript panels inside the agent Call Workspace and trigger automated AI summaries upon call completions.
**Depends on**: Phase 1
**Requirements**: VIEW-01, VIEW-02, VIEW-03, VIEW-04, VIEW-05, AISM-01, AISM-02, AISM-03, AISM-04
**Success Criteria** (what must be TRUE):
  1. Agent Dashboard displays a dedicated Transcript Panel inside the Active Call workspace updating in real-time.
  2. Transcript viewer separates CUSTOMER, AGENT, AI_BOT, and SYSTEM lines with timestamps and supports text keyword search.
  3. Completed calls automatically trigger `ai-summary-service` to generate structured JSON summaries (issues, sentiment, action items) via LLM.
**Plans**: 2 plans

Plans:
- [ ] 02-01: Build frontend Transcript Panel component, WebSocket hook, timeline separators, and search controls in Agent Dashboard.
- [ ] 02-02: Build backend `ai-summary-service` with LLM prompt templating, schema-validation, and database persistence.

---

### Phase 3: Event-Driven Kafka & Analytics Foundation
**Goal**: Decouple operational flow using transactional event-sourcing with Kafka and build basic analytics dashboards.
**Depends on**: Phase 2
**Requirements**: EVNT-01, EVNT-02, EVNT-03, ANLT-01, ANLT-02, ANLT-03
**Success Criteria** (what must be TRUE):
  1. Microservices publish and consume lifecycle facts asynchronously via Kafka (sessions, recordings, summaries).
  2. Core KPIs (total sessions, average duration, recording success, transcript coverage) are calculated continuously.
  3. Analytics Dashboard panel in the Agent Dashboard renders aggregated metrics visually.
**Plans**: 2 plans

Plans:
- [ ] 03-01: Setup Kafka broker configuration, transactional outbox handlers, and pub/sub topics across microservices.
- [ ] 03-02: Build analytics background metrics consumer, database view caches, and the frontend Analytics Dashboard UI.

---

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Recording & Transcription Infrastructure | 0/2 | Not started | - |
| 2. Agent Transcript Viewer & AI Summaries | 0/2 | Not started | - |
| 3. Event-Driven Kafka & Analytics Foundation | 0/2 | Not started | - |
