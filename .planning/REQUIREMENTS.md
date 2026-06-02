# Requirements: EngageFlow Phase 2

**Defined:** 2026-06-02
**Core Value:** Provide a seamless, durable business record for every customer call engagement with live assistance, transcription, and post-call summaries.

## v1 Requirements

### 1. Recording Infrastructure
- [ ] **RECD-01**: User can start a session recording via `POST /sessions/{id}/recording/start`.
- [ ] **RECD-02**: User can stop a session recording via `POST /sessions/{id}/recording/stop`.
- [ ] **RECD-03**: User can query all recordings for an engagement session via `GET /sessions/{id}/recordings`.
- [ ] **RECD-04**: System persists recording metadata in PostgreSQL `recordings` table (attributes: id, tenant_id, session_id, recording_url, duration, status, created_at).
- [ ] **RECD-05**: System stores call recording MP4 files securely in tenant-scoped object storage (MinIO `cx-recordings` bucket).

### 2. Transcript Pipeline
- [ ] **TRNS-01**: System ingests audio streaming chunks and converts them to text segments using Deepgram, OpenAI, or AssemblyAI.
- [ ] **TRNS-02**: System persists transcript segments to PostgreSQL `transcripts` table at segment-level (attributes: id, tenant_id, session_id, speaker, text, start_time, end_time, confidence).
- [ ] **TRNS-03**: System accepts transcript segments via `POST /transcripts/events` endpoint.
- [ ] **TRNS-04**: User can fetch the full transcript of a session via `GET /sessions/{id}/transcript`.

### 3. Transcript Viewer (Agent Dashboard)
- [ ] **VIEW-01**: Agent Dashboard displays a dedicated Transcript Panel inside the Active Call workspace.
- [ ] **VIEW-02**: Transcript Panel supports real-time transcript updates streaming via WebSockets/SSE.
- [ ] **VIEW-03**: Transcript Panel displays speaker separation (CUSTOMER, AGENT, AI_BOT, SYSTEM) with session timeline tags.
- [ ] **VIEW-04**: Agent can search transcript text by keyword.
- [ ] **VIEW-05**: Agent can download the finalized transcript in a standard format (TXT/JSON).

### 4. AI Summary Service
- [ ] **AISM-01**: System introduces `ai-summary-service` to process completed session transcripts.
- [ ] **AISM-02**: AI Summary Service processes transcripts and generates a structured JSON summary (attributes: summary, customerIssue, sentiment, actionItems, followUpRequired).
- [ ] **AISM-03**: AI Summary Service correctly extracts customer sentiment and primary issue classification.
- [ ] **AISM-04**: AI Summary Service extracts concrete action items and labels follow-up requirements.

### 5. Event-Driven Kafka Foundation
- [ ] **EVNT-01**: System publishes and consumes Kafka events for session lifecycle states: `session.created`, `session.started`, and `session.completed`.
- [ ] **EVNT-02**: System publishes and consumes Kafka events for recording lifecycle states: `recording.started` and `recording.completed`.
- [ ] **EVNT-03**: System publishes and consumes Kafka events for AI processing completions: `transcript.generated` and `summary.generated`.

### 6. Analytics Foundation
- [ ] **ANLT-01**: System aggregates core session metrics: total sessions count, completed sessions count, and average session duration.
- [ ] **ANLT-02**: System calculates performance KPIs: transcript coverage rate, recording success rate, and summary generation rate.
- [ ] **ANLT-03**: Agent Dashboard displays metrics inside a visual Analytics Dashboard.

## v2 Requirements
- **WHSP-01**: Transition to self-hosted speech models (Whisper/WhisperX/NeMo) for transcription to eliminate external API costs.
- **SYNC-01**: Auto-synchronize finalized AI summaries and ticketing statuses directly to external CRMs (Salesforce/HubSpot).

## Out of Scope

| Feature | Reason |
|---------|--------|
| Multi-channel audio stream splitting | Increases local media pipeline complexity; Phase 2 multiplexes tracks at the bridge. |
| Automatic ticket routing to queues | Deferred to Phase 3 queue prioritization sprint. |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| RECD-01     | Phase 1 | Pending |
| RECD-02     | Phase 1 | Pending |
| RECD-03     | Phase 1 | Pending |
| RECD-04     | Phase 1 | Pending |
| RECD-05     | Phase 1 | Pending |
| TRNS-01     | Phase 2 | Pending |
| TRNS-02     | Phase 2 | Pending |
| TRNS-03     | Phase 2 | Pending |
| TRNS-04     | Phase 2 | Pending |
| VIEW-01     | Phase 3 | Pending |
| VIEW-02     | Phase 3 | Pending |
| VIEW-03     | Phase 3 | Pending |
| VIEW-04     | Phase 3 | Pending |
| VIEW-05     | Phase 3 | Pending |
| AISM-01     | Phase 4 | Pending |
| AISM-02     | Phase 4 | Pending |
| AISM-03     | Phase 4 | Pending |
| AISM-04     | Phase 4 | Pending |
| EVNT-01     | Phase 5 | Pending |
| EVNT-02     | Phase 5 | Pending |
| EVNT-03     | Phase 5 | Pending |
| ANLT-01     | Phase 6 | Pending |
| ANLT-02     | Phase 6 | Pending |
| ANLT-03     | Phase 6 | Pending |

**Coverage:**
- v1 requirements: 24 total
- Mapped to phases: 24
- Unmapped: 0 ✓

---
*Requirements defined: 2026-06-02*
*Last updated: 2026-06-02 after initial definition*
