# Phase 1: Recording & Transcription Infrastructure - Context

**Gathered:** 2026-06-02
**Status:** Ready for planning
**Source:** Phase 2 Sprint Scope Definition

<domain>
## Phase Boundary

Phase 1 establishes the storage and streaming foundations for the EngageFlow customer voice/video call record keeping. It constructs the independent backend microservices `recording-service` and `transcript-service` within the Maven monorepo to handle Start/Stop session recording commands, S3/MinIO MP4 file storage, Deepgram/OpenAI/AssemblyAI text translation, and Postgres database segment persistence.

</domain>

<decisions>
## Implementation Decisions

### Microservices Structure
- Create new Java 21 / Spring Boot 3 modules `services/recording-service` and `services/transcript-service` inside the monorepo.
- Apply clean Hexagonal Architecture layers (`domain`, `application/port/in`, `application/port/out`, `application/usecase`, `adapter/in/rest`, `adapter/out/persistence`, `config`).
- Share structural abstractions by depending on modules in `services/shared/` (`shared-kernel`, `shared-security`, `shared-events`, `shared-observability`).

### Recording Storage & Schemas
- Store raw call recording MP4 artifacts in S3 / local MinIO bucket `cx-recordings`.
- Path convention: `s3://cx-recordings/{environment}/tenant/{tenantId}/session/{sessionId}/recording/{recordingId}.mp4`.
- Persist recording metadata in Postgres table `recordings`:
  - `id` (UUID, primary key)
  - `tenant_id` (UUID, indexed, mandatory isolation filter)
  - `session_id` (UUID, foreign session link)
  - `recording_url` (text, local/signed object URL)
  - `duration` (integer seconds)
  - `status` (text enum: `STARTING`, `RECORDING`, `COMPLETED`, `FAILED`)
  - `created_at` (timestamptz)

### Ingestion APIs
- `POST /api/v1/sessions/{id}/recording/start` -> Triggers Jibri WebRTC recording stream.
- `POST /api/v1/sessions/{id}/recording/stop` -> Terminates recording, uploads MP4, updates status.
- `GET /api/v1/sessions/{id}/recordings` -> Returns a list of signed short-lived URLs.

### Transcript Pipeline & Schemas
- Stream raw PCM call audio to Deepgram WebSocket API.
- Persist final text segments in Postgres table `transcripts` at the segment level:
  - `id` (UUID, primary key)
  - `tenant_id` (UUID, indexed, mandatory isolation filter)
  - `session_id` (UUID, foreign session link)
  - `speaker` (text enum: `CUSTOMER`, `AGENT`, `AI_BOT`, `SYSTEM`)
  - `text` (text segment)
  - `start_time` (double/integer milliseconds since call start)
  - `end_time` (double/integer milliseconds since call start)
  - `confidence` (double/float score)
- Traceability endpoints:
  - `POST /api/v1/transcripts/events` -> Endpoint for STT stream packet ingestion callbacks.
  - `GET /api/v1/sessions/{id}/transcript` -> Retreive full segment list of the session.

### the agent's Discretion
- Database entity columns and index layouts (composite index on `(tenant_id, session_id)` for quick queries).
- Spring Actuator integrations, port mapping allocations in Docker, and unit tests using mock ports.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Core Platform Standards
- `.agents/AGENTS.md` — central engineering rules and tenant boundary constraints.
- `docs/standards/backend-standards.md` — Java 21, Spring Boot, Hexagonal Architecture, validation and error specifications.
- `docs/standards/frontend-standards.md` — React, Zustand, and real-time query cache parameters.
- `docs/architecture/architecture.md` — overall system planes, WebRTC Jitsi flows, Jigasi streaming.

### Local Development Setup
- `docs/local-development-setup.md` — docker services mapping, database initialization, and troubleshooting steps.
- `docker-compose.yml` — postgres, minio, and loki port parameters.

</canonical_refs>

<specifics>
## Specific Ideas

- Jitsi external scripts are currently loaded in `jitsi-adapter` package.
- Unit testing must utilize `@Testcontainers` to start Postgres and Redis in memory during verification.

</specifics>

<deferred>
## Deferred Ideas

- Self-hosted Whisper model orchestration is deferred to v2.
- Kafka topic bindings and consumer processors are deferred to Phase 3.
- `ai-summary-service` LLM prompt generation is deferred to Phase 2.

</deferred>

---
*Phase: 01-recording-transcription-infrastructure*
*Context gathered: 2026-06-02 via Phase 2 Sprint Scope Definition*
