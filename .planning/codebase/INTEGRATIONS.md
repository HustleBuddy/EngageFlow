# External Integrations

**Analysis Date:** 2026-06-02

## Database & Storage Integrations

### PostgreSQL
- **Role:** Primary transactional database for persistent, queryable relational data.
- **Usage:**
  - `auth-service` stores tenant details, user profiles, credentials, and roles.
  - `session-service` stores session state lifecycle (`engagement_sessions` table) and participant assignments.
  - Jitsi room and recording metadata.
- **Port:** Local port `5433` maps to container port `5432`.
- **Database Name:** `engageflow_db`.
- **User:** `engageflow`.

### Redis
- **Role:** Ephemeral in-memory key-value cache and high-performance operations buffer.
- **Usage:**
  - Gateway routing cache and token blacklist.
  - Short-lived active session presence flags.
  - Live agent availability routing states and queues (in `routing-service`).
  - Short-term conversation memory slices for active AI calls.
  - Idempotency key tracking window (locks).
- **Port:** Local port `6379`.
- **Key Scoping Convention:** `tenant:{tenantId}:session:{sessionId}:presence`, `tenant:{tenantId}:routing:queue:{queueId}`, `tenant:{tenantId}:idempotency:{operation}:{key}`.

### S3 Compatible Object Storage (MinIO)
- **Role:** High-volume binary object store.
- **Usage:**
  - Local local development uses **MinIO** running on ports `9000` (API) and `9001` (console UI).
  - Initializes three default buckets via container script:
    - `cx-recordings` - Video and audio MP4 recording files.
    - `cx-transcripts` - Long-term finalized JSON transcripts.
    - `cx-knowledge` - Uploaded PDF/DOCX source documents.
  - **S3 Path Convention:** `s3://cx-recordings/{environment}/tenant/{tenantId}/session/{sessionId}/recording/{recordingId}.mp4`.
  - Production deployments map directly to AWS S3.

## Event Broker & Messaging

### Apache Kafka
- **Role:** Distributed streaming platform for asynchronous, event-driven service coordination, analytics fan-out, and audit trails.
- **Usage:**
  - Backend microservices publish business facts to Kafka topics when a state transition completes (e.g. `engagement.session.created`).
  - Asynchronous consumers process these events to perform background tasks (e.g. generating AI summaries, updating tickets in CRM, logging analytics).
- **Port:** Local port `29092` (host) and `9092` (broker container).
- **Core Topics:**
  - `cx.session.events.v1` - Session lifecycle transitions
  - `cx.routing.events.v1` - Agent matching and queue updates
  - `cx.jitsi.events.v1` - Call media, room join/leave, recording start/stop events
  - `cx.transcript.events.v1` - Live transcript segments and finalizations
  - `cx.ai.events.v1` - AI suggestion and summary outputs
- **Message Structure:** Versioned JSON event envelope defined by `EventEnvelope<T>` in `shared-events` containing standard tracing headers (`x-correlation-id`, `x-tenant-id`, `x-causation-id`).

## Media & Real-time Communication

### Jitsi Meet
- **Role:** Real-time WebRTC media server layer supplying video/voice calling channels.
- **Components:**
  - **Jitsi Meet Embedded IFrame UI:** Embedded inside both `customer-widget` and `agent-dashboard` through the Jitsi Meet IFrame API wrapper `jitsi-adapter` package.
  - **Prosody:** Signaling and authentication layer. Authenticates users using role-scoped short-lived JWT tokens signed by the backend `Jitsi Control Service` (using `JwtTokenProvider` under `shared-security`).
  - **Jibri (Jitsi Recording):** Background recorder container that joins the WebRTC session, captures stream frames, builds MP4 outputs, and pushes them to S3/MinIO.
  - **Jigasi / Custom Audio Bridge:** Custom SIP adapter that intercepts call audio streams, multiplexes client channels, and feeds them into the transcription system.

## AI & Cognitive Services

### Speech-To-Text (STT) Ingestion
- **Role:** Streaming speech transcriber.
- **Integration:** Audio streams generated from the Jitsi audio bridge are pushed in real time via WebSockets or streaming HTTP to the STT provider.
- **Behavior:** STT returns partial (provisional) segments followed by a finalized text segment. The frontend `agent-dashboard` subscribes to these streams to display live transcripts.

### Text-To-Speech (TTS) Synthesis
- **Role:** Speech synthesis engine for AI voice participants.
- **Integration:** Synthesizes voice outputs from LLM answers and injects the resulting audio stream directly back into the Jitsi WebRTC room audio channel via the custom injection bridge.

### Large Language Model (LLM) Orchestrator
- **Role:** Natural language processor driving copilots, voice bots, and summarizers.
- **Integration:** Backend `AI Orchestrator` formats prompts containing conversation histories (from Redis) and RAG context (from `Knowledge Service`) and calls cognitive APIs (e.g. Gemini, OpenAI) to generate schema-validated JSON recommendations.

### Vector Database
- **Role:** Vector similarity search backend driving Retrieval-Augmented Generation (RAG).
- **Integration:** `Knowledge Service` generates embeddings from uploaded documents, stores metadata in PostgreSQL, and pushes vector embeddings to a vector database (e.g. Pgvector, Pinecone). Similarity search queries apply strict `tenant_id` filters first to ensure absolute tenant isolation.

---

*Integrations analysis: 2026-06-02*
*Update when external integrations change*
