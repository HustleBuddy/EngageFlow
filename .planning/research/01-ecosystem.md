# Phase 2 Technical Research: Ecosystem Integration

**Research Date:** 2026-06-02

## 1. Recording Infrastructure: Jibri & MinIO/S3

### Jitsi Recording Architecture (Jibri)
- Jibri acts as a virtual participant that joins the WebRTC conference, captures the rendering screen and audio outputs, and streams/records the session.
- **Start/Stop Integration Flow:**
  1. REST commands `POST /sessions/{id}/recording/start` are handled by `session-service` and delegated to `Jitsi Control Service`.
  2. Jitsi Control Service sends a signaling command to start Jibri.
  3. Jibri starts recording, saving local video/audio fragments in `containers`.
  4. On stop command or call end, Jibri wraps up the file and pushes the compiled MP4 to MinIO bucket `cx-recordings`.
  5. Callback is sent to `recording-service` with file size, duration, and URL, updating database status.

### Tenant-Scoped Storage Convention
- Files must be isolated under S3 paths: `s3://cx-recordings/{environment}/tenant/{tenantId}/session/{sessionId}/recording/{recordingId}.mp4`.
- Signed URLs returned to clients (`GET /sessions/{id}/recordings`) must have an expiration window of exactly 15 minutes to guarantee security boundaries.

---

## 2. Speech Ingestion & Segment-level Transcription

### STT Integrations (Deepgram, OpenAI, AssemblyAI)
- **Deepgram WebSockets (Live):** Best for real-time dashboard updates. Jigasi multiplexes client voice tracks and streams raw PCM audio to Deepgram's live websocket endpoint.
- Deepgram returns real-time JSON segments:
  - speaker number (diarization)
  - transcript string
  - start and end ms timestamps
  - word-level confidence scores
- **AssemblyAI / OpenAI Whisper (Batch Fallback):** If streaming connections fail, the compiled recording MP4 is sent to a batch STT API post-call to reconstruct the transcript.

### Database Persistence Model
- Individual transcript segments must be persisted to the `transcripts` table at the segment level.
- Multi-tenant partitioning: every insert query must include `tenant_id` and be indexed by `(tenant_id, session_id, start_time)`.

---

## 3. Structured AI Summarization

### JSON Schema Extraction
To extract reliable, parsable analytics from transcripts, `ai-summary-service` compiles the entire finalized segment log and triggers an LLM call using strict schema-validation formats.

**LLM System Prompt Structure:**
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "summary": { "type": "string", "description": "Concise summary of the interaction." },
    "customerIssue": { "type": "string", "description": "Primary issue described by the customer." },
    "sentiment": { "type": "string", "enum": ["POSITIVE", "NEUTRAL", "NEGATIVE", "MIXED"] },
    "actionItems": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Verifiable next steps with owners."
    },
    "followUpRequired": { "type": "boolean" }
  },
  "required": ["summary", "customerIssue", "sentiment", "actionItems", "followUpRequired"]
}
```

---

## 4. Decoupled Event-Driven Backbone with Kafka

### Decoupling with Event Sourcing
Instead of letting the session orchestrator invoke summaries or recordings synchronously, microservices communicate using versioned Kafka events.

**Transactional Outbox Flow:**
1. Call ended -> `session-service` writes `status = COMPLETED` to Postgres, and writes a pending `session.completed` event to an outbox table in the same database transaction.
2. An outbox worker sweeps the table and publishes the event to `cx.session.events.v1` topic.
3. `ai-summary-service` and `recording-service` consume `session.completed` to trigger background summary extraction and recording finalizations.

---

*Research Ecosystem: 2026-06-02*
*Reference during sprint planning*
