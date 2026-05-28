# EngageFlow Architecture

Repository source of truth: `.agents/AGENTS.md`, `docs/architecture/architecture.md`, `docs/architecture/ai-engineering.md`, `docs/standards/`, `.agents/workflows/`, and `.agents/skills/`.

Repository-native markdown documentation is authoritative for ongoing development.

This document describes the enterprise architecture for EngageFlow, a multi-tenant SaaS platform for customer voice/video engagement, AI-assisted support and sales workflows, live transcription, AI summaries, knowledge-base answers, ticketing, CRM updates, analytics, and compliance.

The architecture is optimized for Java 21, Spring Boot, React, PostgreSQL, Redis, Kafka, AWS, Docker, Kubernetes, Jitsi, LLM orchestration, RAG pipelines, and STT/TTS systems.

## Architecture Goals

- Provide low-friction customer engagement from web widget, mobile app, QR code, campaign link, or support link.
- Support AI-first, human-first, and AI-to-human escalation workflows.
- Treat every engagement as a durable business record with transcript, recording metadata, summary, ticket/follow-up, analytics, and audit trail.
- Keep media infrastructure separate from business session state.
- Preserve strict tenant isolation across APIs, databases, caches, events, object storage, vector search, logs, traces, and Jitsi credentials.
- Use synchronous APIs for immediate user-facing actions and Kafka for lifecycle facts, fan-out, analytics, AI pipelines, and integration workflows.
- Make failures observable, retryable where safe, and idempotent at service boundaries.

## System Architecture

### Overall System Design

The platform is organized into five primary planes:

1. Engagement plane: customer widget, agent workspace, API gateway, session lifecycle, routing, and notifications.
2. Media plane: Jitsi Meet, Jitsi Videobridge, Jicofo, Prosody, Jibri, and Jigasi/custom audio bridge.
3. AI plane: STT, LLM orchestration, RAG, sentiment/intent, TTS, tool calling, memory, and fallback policy.
4. Data plane: PostgreSQL, Redis, Kafka, object storage, vector DB, and analytics read models.
5. Governance plane: tenant management, security, consent, retention, audit logs, observability, and compliance.

```mermaid
flowchart TB
    Customer["Customer Web/Mobile Widget"]
    Agent["Agent Workspace"]
    Gateway["API Gateway + Auth + Tenant Resolver"]

    Session["Session Service"]
    Routing["Routing Service"]
    JitsiControl["Jitsi Control Service"]
    Transcript["Transcript Service"]
    AI["AI Orchestrator"]
    Knowledge["Knowledge Service"]
    Ticket["Ticket Service"]
    Notification["Notification Service"]
    Analytics["Analytics Service"]
    Compliance["Compliance Service"]

    JitsiMeet["Jitsi Meet Embedded UI"]
    JVB["Jitsi Videobridge"]
    Jicofo["Jicofo"]
    Prosody["Prosody"]
    Jibri["Jibri Recording"]
    Jigasi["Jigasi / Custom Audio Bridge"]

    Postgres[("PostgreSQL")]
    Redis[("Redis")]
    Kafka[("Kafka")]
    ObjectStorage[("Object Storage")]
    VectorDB[("Vector DB")]
    Warehouse[("Analytics Warehouse / Read Models")]

    Customer --> Gateway
    Agent --> Gateway
    Gateway --> Session
    Gateway --> Routing
    Gateway --> JitsiControl
    Gateway --> AI
    Gateway --> Knowledge
    Gateway --> Ticket

    Session --> Postgres
    Session --> Redis
    Session --> Kafka
    Routing --> Redis
    Routing --> Postgres
    Routing --> Kafka
    JitsiControl --> Postgres
    JitsiControl --> Kafka
    Transcript --> Postgres
    Transcript --> Kafka
    AI --> Redis
    AI --> Kafka
    AI --> Knowledge
    Knowledge --> Postgres
    Knowledge --> VectorDB
    Knowledge --> ObjectStorage
    Ticket --> Postgres
    Ticket --> Kafka
    Notification --> Kafka
    Analytics --> Kafka
    Analytics --> Warehouse
    Compliance --> Postgres
    Compliance --> Kafka

    Customer --> JitsiMeet
    Agent --> JitsiMeet
    JitsiMeet --> Prosody
    JitsiMeet --> Jicofo
    JitsiMeet --> JVB
    Jibri --> JVB
    Jigasi --> JVB
    Jigasi --> Transcript
    JitsiControl --> Prosody
    JitsiControl --> Jibri
    Jibri --> ObjectStorage
```

### Service Boundaries

Service ownership is intentionally narrow. Each service owns its write model and publishes events for other services to react to.

| Service | Owns | Does Not Own |
| --- | --- | --- |
| API Gateway | Request routing, authentication enforcement, tenant resolution, rate limits | Domain lifecycle, AI prompts, Jitsi room state |
| Session Service | Engagement session lifecycle, session status, room mapping reference | Jitsi JWT signing, routing decisions, LLM output |
| Routing Service | Agent availability, queues, skill matching, escalation assignment | Session source of truth, Jitsi room creation |
| Jitsi Control Service | Room creation, JWT generation, Jitsi callbacks, recording control | Customer profile, ticketing, summary generation |
| Transcript Service | Segment-level transcript persistence, live transcript fan-out, post-call transcript finalization | Prompting, knowledge retrieval, ticket creation |
| AI Orchestrator | LLM prompts, model calls, tool calls, output validation, suggestions, summaries | Knowledge document storage, ticket lifecycle |
| Knowledge Service | Document ingestion, chunking, embeddings, vector retrieval, citations | Session lifecycle, AI provider execution |
| Ticket Service | Ticket creation, priority, category, SLA, CRM/ticketing sync | AI summary generation, transcript storage |
| Notification Service | Email, SMS, WhatsApp, in-app delivery | Routing decisions, transcript state |
| Analytics Service | KPI aggregation, dashboards, call quality metrics, AI containment analytics | Operational source-of-truth writes |
| Compliance Service | Consent, retention, audit logs, PII controls | Session routing, Jitsi media routing |

### Repository-Level Boundary Rule

A service may read another service's state only through an API, documented event, or approved read model. Direct cross-service table writes are prohibited. Direct cross-service table reads require explicit architecture review because they create hidden coupling and tenant-isolation risk.

## Request Flow

Customer and agent requests enter through the API Gateway. The gateway authenticates or validates signed customer entry tokens, resolves tenant context, applies rate limits, and forwards to the owning service.

```mermaid
sequenceDiagram
    autonumber
    participant Client as Customer Widget / Agent Workspace
    participant Gateway as API Gateway
    participant Session as Session Service
    participant Routing as Routing Service
    participant Jitsi as Jitsi Control Service
    participant DB as PostgreSQL
    participant Bus as Kafka

    Client->>Gateway: POST /sessions
    Gateway->>Gateway: Authenticate or validate signed entry token
    Gateway->>Gateway: Resolve tenant context
    Gateway->>Session: CreateCustomerSessionCommand
    Session->>DB: Insert engagement_sessions
    Session->>Bus: Publish engagement.session.created via outbox
    Session-->>Gateway: Session id + routing mode
    Gateway-->>Client: 201 Created

    Session->>Routing: Request initial routing decision
    Routing->>DB: Read agent skills / availability snapshot
    Routing->>Bus: Publish routing.mode.selected
    Routing-->>Session: AI_FIRST / HUMAN_FIRST / QUEUED

    Client->>Gateway: POST /sessions/{id}/join
    Gateway->>Session: Validate session joinability
    Session->>Jitsi: Generate join info
    Jitsi->>DB: Persist room/JWT metadata
    Jitsi-->>Session: Domain, roomName, role-scoped JWT
    Session-->>Gateway: JitsiJoinInfo
    Gateway-->>Client: Join details
```

### API Communication Patterns

| Pattern | Use For | Examples |
| --- | --- | --- |
| Synchronous REST | User-facing operations requiring immediate response | Create session, fetch session, generate join info, escalate |
| WebSocket or SSE | Live agent workspace updates | Queue updates, transcript segments, AI suggestions, session status |
| Kafka events | Durable lifecycle facts and fan-out | Session created, transcript finalized, summary generated |
| Internal service call | Immediate dependency inside a bounded workflow | Session Service requesting Jitsi join info |
| Batch/worker jobs | Post-call and back-office processing | Transcript cleanup, summary generation, analytics aggregation |

### Sync vs Async Boundaries

Use synchronous boundaries only when the caller cannot continue without the result. Use asynchronous events when work is long-running, fan-out oriented, retryable, or not required for immediate UI progression.

| Workflow Step | Boundary | Rationale |
| --- | --- | --- |
| Create engagement session | Sync API + async event | User needs session id immediately; downstream services need lifecycle fact |
| Generate Jitsi join info | Sync API | Client cannot join without room and JWT |
| Start recording | Sync command + async completion event | User needs acknowledgement; recording may complete later |
| Transcript segment ingestion | Async or lightweight sync ingest | High-volume stream must tolerate retries and ordering gaps |
| Live copilot suggestion | Sync API or realtime request | Agent needs immediate suggestion with timeout fallback |
| Post-call summary | Async event-driven job | LLM latency and retries should not block call completion |
| Ticket creation from summary | Async consumer | Derived workflow with idempotency and policy checks |
| Analytics updates | Async | Aggregation and dashboards should not affect user flow |

## Event Flow

Kafka is the event backbone for lifecycle facts, AI pipeline transitions, recording events, transcript finalization, ticket creation, notifications, analytics, and compliance evidence.

```mermaid
flowchart LR
    Session["Session Service"] -->|engagement.session.created| Kafka[(Kafka)]
    Session -->|engagement.session.escalated| Kafka
    Session -->|engagement.session.completed| Kafka
    Jitsi["Jitsi Control Service"] -->|jitsi.room.created| Kafka
    Jitsi -->|jitsi.recording.started| Kafka
    Jitsi -->|jitsi.recording.completed| Kafka
    Transcript["Transcript Service"] -->|transcript.segment.created| Kafka
    Transcript -->|transcript.finalized| Kafka
    AI["AI Orchestrator"] -->|ai.suggestion.generated| Kafka
    AI -->|ai.summary.generated| Kafka
    Ticket["Ticket Service"] -->|ticket.created| Kafka
    Knowledge["Knowledge Service"] -->|knowledge.document.ingested| Kafka
    Compliance["Compliance Service"] -->|compliance.consent.recorded| Kafka

    Kafka --> Routing["Routing Service"]
    Kafka --> AI
    Kafka --> Ticket
    Kafka --> Notification["Notification Service"]
    Kafka --> Analytics["Analytics Service"]
    Kafka --> Compliance
```

### Event Envelope

All events must use a versioned envelope.

```json
{
  "eventId": "3ec8cc1e-f408-46d6-b60f-6ebf1538becc",
  "eventType": "engagement.session.created",
  "schemaVersion": 1,
  "tenantId": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538",
  "occurredAt": "2026-05-28T10:15:30Z",
  "correlationId": "2b781a70-6726-4a65-a003-22ad4b89bdb7",
  "causationId": "01J0EXAMPLE",
  "producer": "session-service",
  "payload": {
    "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
    "entryPoint": "WEB_WIDGET",
    "routingMode": "AI_FIRST"
  }
}
```

### Event Processing Rules

- Events are facts, not commands.
- Producers publish only after durable state is committed, preferably through an outbox pattern.
- Consumers must be idempotent by `eventId` and by domain idempotency key where applicable.
- Event schemas must be versioned and backward compatible during rolling deployments.
- Poison messages must go to dead-letter topics with tenant id, event id, topic, partition, offset, and failure reason.

## Media Flow

Jitsi handles real-time media. EngageFlow controls room lifecycle, authorization, recording, session state, and business workflows.

```mermaid
flowchart TB
    Customer["Customer Browser"]
    Agent["Agent Browser"]
    Meet["Jitsi Meet IFrame"]
    Prosody["Prosody Signaling/Auth"]
    Jicofo["Jicofo Conference Focus"]
    JVB["Jitsi Videobridge Media Routing"]
    Jibri["Jibri Recording/Streaming"]
    Jigasi["Jigasi / Custom Audio Bridge"]
    Transcript["Transcript Service"]
    Storage[("Object Storage")]

    Customer --> Meet
    Agent --> Meet
    Meet --> Prosody
    Meet --> Jicofo
    Meet --> JVB
    JVB --> Customer
    JVB --> Agent
    JVB --> Jibri
    JVB --> Jigasi
    Jibri --> Storage
    Jigasi --> Transcript
```

### Media Rules

- Clients embed Jitsi Meet through the Jitsi IFrame API.
- Clients never create production room names or JWTs.
- Jitsi Control Service owns room names, JWT claims, participant roles, expiration, recording control, and callback normalization.
- Jitsi room names must be opaque and tenant-safe. They must not include PII.
- Public `meet.jit.si` is not acceptable for production. Use managed Jitsi or self-hosted production Jitsi.
- Media flow must not depend on application database availability once participants have valid join information, but business state reconciliation must catch up through callbacks and events.

## Jitsi Integration Flow

```mermaid
sequenceDiagram
    autonumber
    participant Client as Customer/Agent Client
    participant Gateway as API Gateway
    participant Session as Session Service
    participant JitsiControl as Jitsi Control Service
    participant Prosody as Prosody
    participant Meet as Jitsi Meet IFrame
    participant Bus as Kafka

    Client->>Gateway: POST /sessions/{id}/join
    Gateway->>Session: Validate tenant, role, session state
    Session->>JitsiControl: Create or fetch room join info
    JitsiControl->>JitsiControl: Build opaque room name
    JitsiControl->>JitsiControl: Sign role-scoped short-lived JWT
    JitsiControl->>Bus: Publish jitsi.room.created if new
    JitsiControl-->>Session: domain, roomName, jwt, displayName
    Session-->>Gateway: JitsiJoinInfo
    Gateway-->>Client: JitsiJoinInfo
    Client->>Meet: Initialize IFrame API
    Meet->>Prosody: Authenticate using JWT
    Prosody-->>Meet: Accepted
```

### Jitsi Event Handling

Jitsi callbacks must be normalized by Jitsi Control Service before entering the platform event model.

```text
Jitsi callback
  -> verify callback authenticity
  -> map provider payload to platform event
  -> persist room/participant/recording state
  -> publish jitsi.* event through outbox
```

## Transcript Flow

Transcript handling supports live agent assistance and post-call processing. The source architecture supports Jigasi or a custom bot for SIP/transcription/audio bridge.

```mermaid
sequenceDiagram
    autonumber
    participant Audio as Jitsi Audio Bridge
    participant STT as STT Service
    participant Transcript as Transcript Service
    participant Redis as Redis
    participant AgentUI as Agent Workspace
    participant DB as PostgreSQL
    participant Bus as Kafka

    Audio->>STT: Stream audio frames with session context
    STT-->>Transcript: Partial transcript segment
    Transcript->>Redis: Publish live partial segment
    Redis-->>AgentUI: Realtime transcript update
    STT-->>Transcript: Final transcript segment
    Transcript->>DB: Persist segment with tenant/session/speaker/timestamps
    Transcript->>Bus: Publish transcript.segment.created
    Transcript->>Redis: Publish final segment
    Redis-->>AgentUI: Replace partial with final segment
    Transcript->>Bus: Publish transcript.finalized after session completion
```

### Transcript Data Requirements

Each persisted transcript segment must include:

- `tenant_id`
- `session_id`
- speaker type: customer, agent, AI participant, system
- optional speaker reference
- start and end timestamp in milliseconds
- transcript text
- language
- confidence score where available
- source: streaming STT, batch STT, corrected transcript
- creation timestamp

### Transcript Failure Handling

- Partial segment loss is tolerable if final segment arrives.
- Final segment persistence must be retried with idempotency by `(tenantId, sessionId, sourceSegmentId)`.
- STT provider outages must degrade to "transcription unavailable" state, not fail the call.
- Batch transcript cleanup may run after call completion when streaming transcript confidence is low.

## Recording Flow

Recording is controlled by Jitsi Control Service and executed through Jibri. Metadata is stored in PostgreSQL; recording files are stored in tenant-scoped object storage.

```mermaid
sequenceDiagram
    autonumber
    participant Agent as Agent Workspace
    participant Gateway as API Gateway
    participant Session as Session Service
    participant Compliance as Compliance Service
    participant JitsiControl as Jitsi Control Service
    participant Jibri as Jibri
    participant Storage as Object Storage
    participant DB as PostgreSQL
    participant Bus as Kafka

    Agent->>Gateway: POST /sessions/{id}/recording/start
    Gateway->>Session: Validate session and role
    Session->>Compliance: Verify recording consent and tenant policy
    Compliance-->>Session: Allowed
    Session->>JitsiControl: Start recording
    JitsiControl->>Jibri: Start recording for room
    JitsiControl->>DB: Persist recording status STARTING
    JitsiControl->>Bus: Publish jitsi.recording.started
    JitsiControl-->>Session: Accepted
    Session-->>Gateway: 202 Accepted
    Gateway-->>Agent: Recording starting

    Jibri->>Storage: Upload recording artifact
    Jibri-->>JitsiControl: Recording completed callback
    JitsiControl->>DB: Update storage path, duration, status COMPLETED
    JitsiControl->>Bus: Publish jitsi.recording.completed
```

### Recording Rules

- Recording requires consent and role authorization.
- Start/stop operations must be idempotent.
- Recording URLs returned to clients must be short-lived signed URLs.
- Recording object paths must include environment, tenant id, session id, and recording id.
- Retention status must be queryable and auditable.

## AI Orchestration Flow

The AI Orchestrator coordinates LLM calls, prompt templates, tool calls, output validation, summarization, suggestions, sentiment, intent detection, and model fallback.

```mermaid
sequenceDiagram
    autonumber
    participant AgentUI as Agent Workspace
    participant Gateway as API Gateway
    participant AI as AI Orchestrator
    participant Memory as Redis Memory
    participant Knowledge as Knowledge Service
    participant Vector as Vector DB
    participant LLM as LLM Provider
    participant Bus as Kafka

    AgentUI->>Gateway: POST /ai/suggest
    Gateway->>AI: Suggestion request with tenant/session context
    AI->>Memory: Load short-lived conversation memory
    AI->>Knowledge: Retrieve tenant-scoped knowledge
    Knowledge->>Vector: Search with tenant and visibility filters
    Vector-->>Knowledge: Relevant chunks
    Knowledge-->>AI: Chunks with citations
    AI->>AI: Build versioned prompt and tool context
    AI->>LLM: Generate structured suggestion
    LLM-->>AI: Candidate response
    AI->>AI: Validate schema, policy, citations, safety
    AI->>Memory: Update memory snapshot
    AI->>Bus: Publish ai.suggestion.generated
    AI-->>Gateway: Suggestion with citations and confidence
    Gateway-->>AgentUI: Render editable suggestion
```

### AI Output Contract

AI output consumed by services must be structured and validated.

```json
{
  "suggestedResponse": "I can help explain the policy coverage and premium options.",
  "evidence": [
    {
      "sourceType": "KB_CHUNK",
      "documentId": "f62e9fa8-9a3b-4a1d-b0f6-01a39004eb75",
      "chunkId": "2ad6e362-0e2a-4fa4-9d38-a94ed090f3a0"
    }
  ],
  "confidence": 0.84,
  "risk": "LOW",
  "requiresHumanReview": true
}
```

## RAG Flow

RAG is owned jointly by Knowledge Service and AI Orchestrator, with strict separation:

- Knowledge Service owns ingestion, chunking, embeddings, metadata, retrieval, and citations.
- AI Orchestrator owns prompt assembly, model invocation, tool calling, output validation, and fallback handling.

```mermaid
flowchart LR
    Upload["POST /kb/documents"] --> Validate["Validate tenant, file type, size, malware scan"]
    Validate --> Store["Store source document in object storage"]
    Store --> Extract["Extract text"]
    Extract --> Chunk["Chunk deterministically"]
    Chunk --> Embed["Generate embeddings"]
    Embed --> Persist["Persist kb_documents + kb_chunks metadata"]
    Persist --> Vector["Upsert vectors with tenant namespace/metadata"]
    Vector --> Event["Publish knowledge.document.ingested"]

    Query["AI Orchestrator retrieval request"] --> Filter["Apply tenant + visibility + status filters"]
    Filter --> Search["Vector similarity search"]
    Search --> Rerank["Optional rerank / threshold"]
    Rerank --> Cite["Return chunks with citations"]
```

### Embedding Rules

- Embedding model version must be stored with each chunk.
- Chunk version and document version must be explicit.
- Retrieval must filter by tenant id before or inside vector search, never only after results are returned.
- Old chunks must be retired through status/versioning, not silently deleted without trace.

## STT Pipeline

### Responsibilities

- Capture or receive audio from Jitsi via Jigasi/custom audio bridge.
- Stream audio to STT provider or internal STT service.
- Emit partial and final transcript segments.
- Preserve speaker attribution, timestamps, language, confidence, and source.
- Degrade gracefully when provider latency or availability is poor.

### Pipeline

```text
Jitsi audio
  -> audio bridge
  -> STT stream
  -> partial transcript segments
  -> live UI updates
  -> final transcript segments
  -> PostgreSQL persistence
  -> transcript.segment.created events
  -> transcript.finalized after call completion
```

### STT Failure Rules

- Use timeouts for streaming STT calls.
- Retry transient provider connection failures with bounded backoff.
- Do not retry audio chunks forever if the session already ended and batch fallback is available.
- Mark transcript quality state when confidence is low or segments are missing.

## TTS Pipeline

TTS is used when the AI participant speaks in calls.

```mermaid
sequenceDiagram
    autonumber
    participant AudioIn as STT Final Segment
    participant AI as AI Orchestrator
    participant LLM as LLM Provider
    participant TTS as TTS Service
    participant Bridge as Audio Injection Bridge
    participant Jitsi as Jitsi Room
    participant Transcript as Transcript Service

    AudioIn->>AI: Customer utterance
    AI->>LLM: Generate response using prompt + memory + RAG
    LLM-->>AI: Structured voice response
    AI->>TTS: Synthesize speech
    TTS-->>Bridge: Audio stream
    Bridge->>Jitsi: Inject AI participant audio
    AI->>Transcript: Record AI utterance segment
```

### TTS Rules

- AI speech must be interruptible.
- AI participant must be visible in session state and transcript.
- Generated speech must follow tenant language and compliance settings.
- TTS failure must degrade to text suggestion or human escalation, not block the session.

## Memory Architecture

Conversation memory supports live AI assistance but is not the durable source of truth.

| Memory Type | Store | Lifetime | Purpose |
| --- | --- | --- | --- |
| Live session memory | Redis | Session TTL | Recent turns, active intent, escalation context |
| Durable transcript | PostgreSQL | Tenant retention policy | Source of truth for spoken content |
| AI artifact memory | PostgreSQL | Tenant retention policy | Summaries, prompt metadata, model metadata |
| Knowledge memory | Vector DB + PostgreSQL metadata | Document lifecycle | Retrieval over approved knowledge |

### Memory Rules

- Redis memory must be reconstructable from transcript and AI artifact records where practical.
- Memory keys must include tenant id and session id.
- Do not store raw chain-of-thought.
- Do not use memory across tenants.
- Customer profile memory requires explicit tenant policy and PII controls.

## Escalation Flow

Escalation is a first-class workflow from AI to human agent. It must preserve context and make the handoff visible.

```mermaid
sequenceDiagram
    autonumber
    participant Customer as Customer
    participant AI as AI Orchestrator
    participant Session as Session Service
    participant Routing as Routing Service
    participant Agent as Agent Workspace
    participant Bus as Kafka

    Customer->>AI: Complex or high-risk intent detected
    AI->>Session: Request escalation with reason and context
    Session->>Session: Validate session state and tenant policy
    Session->>Bus: Publish engagement.session.escalated
    Session->>Routing: Assign human agent
    Routing->>Routing: Match by availability, skill, priority
    Routing->>Bus: Publish routing.agent.assigned
    Routing-->>Agent: Realtime assignment
    Agent->>Session: Join session
    Session-->>Agent: Transcript, summary, intent, sentiment, customer context
```

### Escalation Triggers

- Customer explicitly asks for a human.
- Intent is unsupported or high-risk.
- Sentiment indicates frustration or urgency.
- AI confidence is below threshold.
- Tenant policy requires human review.
- STT, LLM, RAG, or TTS failure prevents acceptable AI response.

### Escalation Context

Agent handoff must include:

- Session id and customer context
- Live transcript and final transcript segments available so far
- Detected intent and sentiment
- AI suggestions already shown or spoken
- Knowledge citations used
- Reason for escalation
- Recording and consent state

## Core Services

### API Gateway

#### Responsibilities

- Terminate public API traffic.
- Authenticate users and validate signed customer entry tokens.
- Resolve tenant context from auth, domain, entry token, or configured tenant routing.
- Enforce rate limits and request size limits.
- Route requests to owning services.
- Propagate correlation id, tenant id, actor id, and auth context.

#### Anti-Patterns

- Business lifecycle logic inside gateway filters.
- Gateway generating Jitsi JWTs.
- Gateway calling LLM providers.
- Gateway trusting user-supplied tenant id without verification.

### Session Service

#### Responsibilities

- Own engagement session lifecycle.
- Persist `engagement_sessions`.
- Coordinate with Routing Service for routing mode and human assignment.
- Coordinate with Jitsi Control Service for join information.
- Publish session lifecycle events.
- Enforce valid state transitions.

#### Key APIs

- `POST /sessions`
- `GET /sessions/{id}`
- `POST /sessions/{id}/join`
- `POST /sessions/{id}/assign-agent`
- `POST /sessions/{id}/escalate`
- `POST /sessions/{id}/recording/start`
- `POST /sessions/{id}/recording/stop`

### Routing Service

#### Responsibilities

- Track agent availability.
- Manage live queues.
- Match sessions to agents by skill, priority, language, and availability.
- Support round-robin and priority routing where practical.
- Handle escalation assignment.
- Publish routing decision events.

#### State

- Redis for live queue and availability state.
- PostgreSQL for durable assignment records.

### AI Orchestrator

#### Responsibilities

- Own prompt orchestration, model calls, tool calling, output validation, AI fallback policy, and AI artifacts.
- Generate live agent suggestions.
- Generate post-call summaries.
- Detect sentiment and intent.
- Coordinate STT -> LLM -> TTS voice loop for AI participant flows.
- Publish AI events.

#### Hard Rules

- No raw provider responses leave the service.
- All business-consumed outputs must be schema-validated.
- Prompt and model metadata must be stored with AI artifacts.
- RAG retrieval must be tenant-scoped.

### Transcript Service

#### Responsibilities

- Ingest transcript segments from STT.
- Persist final transcript segments.
- Publish live transcript updates to agent workspace.
- Finalize transcript after session completion.
- Publish transcript events.

### Notification Service

#### Responsibilities

- Send email, SMS, WhatsApp, and in-app notifications.
- Handle delivery retries and provider callbacks.
- Send follow-up messages after ticket/summary workflows.
- Publish delivery status events.

### Analytics Service

#### Responsibilities

- Consume lifecycle, recording, transcript, AI, ticket, and notification events.
- Build KPI read models and dashboards.
- Track response time, handle time, first contact resolution, AI containment, escalation, CSAT, call quality, transcript accuracy, agent productivity, cost per resolved session, and lead conversion.

### Jitsi Control Service

#### Responsibilities

- Create secure room names.
- Generate role-scoped Jitsi JWTs.
- Normalize Jitsi callbacks.
- Control Jibri recording lifecycle.
- Persist room and recording metadata.
- Publish Jitsi events.

### Knowledge Service

#### Responsibilities

- Ingest knowledge-base documents.
- Store source files in object storage.
- Extract text, chunk, embed, and persist metadata.
- Manage vector DB writes and tenant-scoped retrieval.
- Return cited chunks to AI Orchestrator.

### Compliance Service

#### Responsibilities

- Record consent.
- Enforce tenant retention policies.
- Own audit logs.
- Coordinate PII controls.
- Track recording, transcript, export, deletion, and admin changes.

## Infrastructure

### Kafka Usage

Kafka is used for durable event-driven workflows:

- Session lifecycle events
- Routing decisions
- Jitsi room and recording events
- Transcript segment and finalization events
- AI suggestion and summary events
- Knowledge ingestion events
- Ticket creation events
- Notification delivery events
- Analytics aggregation
- Compliance evidence events

Kafka is not used as a database, cache, or request/response substitute for immediate join information.

### Redis Usage

Redis is used for:

- Live routing queues
- Agent presence and availability
- Session presence
- Short-lived conversation memory
- Idempotency windows
- Distributed locks for narrow operational coordination
- Pub/sub or stream-backed realtime fan-out where appropriate

Redis is not the durable source of truth for sessions, transcripts, tickets, recordings, or AI summaries.

### PostgreSQL Usage

PostgreSQL stores core transactional data:

- Tenants
- Users
- Customers
- Engagement sessions
- Jitsi rooms
- Agent assignments
- Transcript segments
- Recording metadata
- AI summaries
- Tickets
- Knowledge document metadata
- Knowledge chunk metadata
- Audit logs

All tenant-scoped tables require `tenant_id`, indexes for tenant-bound access paths, and migration-managed schema changes.

### Vector DB Usage

The vector DB supports tenant-scoped knowledge retrieval. It stores embeddings and searchable metadata for approved knowledge chunks. PostgreSQL remains the source of truth for document and chunk metadata.

Vector search must filter by tenant, document status, and visibility before or during retrieval.

### Object Storage Usage

Object storage stores large binary artifacts:

- Jibri recordings
- Uploaded knowledge-base source files
- Optional transcript exports or compliance exports

Object paths must be tenant-scoped:

```text
s3://cx-platform-{env}/tenant/{tenantId}/session/{sessionId}/recording/{recordingId}.mp4
s3://cx-platform-{env}/tenant/{tenantId}/knowledge/{documentId}/source
```

### Kubernetes Deployment Model

Deploy each backend service independently. Scale user-facing APIs, Kafka consumers, transcript workers, AI workers, and analytics workers separately.

```mermaid
flowchart TB
    Ingress["Ingress / Load Balancer / WAF"]
    FE["Frontend Static Assets / CDN"]
    Gateway["API Gateway Pods"]
    APIs["Spring Boot API Pods"]
    Workers["Kafka Consumer / Worker Pods"]
    AIWorkers["AI / STT / TTS Worker Pods"]
    Jitsi["Jitsi Media Namespace"]
    Data["Managed Data Services"]
    Obs["Observability Stack"]

    Ingress --> FE
    Ingress --> Gateway
    Gateway --> APIs
    APIs --> Workers
    APIs --> AIWorkers
    APIs --> Jitsi
    Workers --> Data
    AIWorkers --> Data
    Jitsi --> Data
    APIs --> Obs
    Workers --> Obs
    AIWorkers --> Obs
    Jitsi --> Obs
```

### Kubernetes Requirements

- Use separate deployments per service.
- Configure resource requests and limits.
- Configure liveness and readiness probes.
- Configure graceful shutdown for HTTP and Kafka consumers.
- Use service accounts with least privilege.
- Use network policies where supported.
- Use horizontal pod autoscaling for API services and worker pools.
- Keep Jitsi media components in an explicitly managed namespace or cluster topology.

### Observability Architecture

Observability must cover technical health and product outcomes.

```mermaid
flowchart LR
    Apps["Services + Frontend"]
    Jitsi["Jitsi Components"]
    Kafka["Kafka"]
    DB["PostgreSQL / Redis / Vector DB"]
    OTel["OpenTelemetry Collector"]
    Logs["Central Logs"]
    Metrics["Metrics Store"]
    Traces["Trace Store"]
    Dashboards["Dashboards"]
    Alerts["Alerts"]

    Apps --> OTel
    Jitsi --> OTel
    Kafka --> OTel
    DB --> OTel
    OTel --> Logs
    OTel --> Metrics
    OTel --> Traces
    Logs --> Dashboards
    Metrics --> Dashboards
    Traces --> Dashboards
    Metrics --> Alerts
    Logs --> Alerts
```

#### Required Signals

- API latency, error rate, saturation, and rate limiting
- Kafka lag, retries, and dead-letter counts
- Jitsi room creation latency and media/recording failure rates
- STT latency and transcript confidence
- LLM latency, validation failures, fallback rate, and cost
- RAG retrieval latency, no-citation count, and tenant filter failures
- Ticket creation and notification delivery failures
- Product KPIs defined in `.agents/AGENTS.md` and this architecture document

## AI Layer

### Prompt Orchestration

Prompts are versioned assets. Each prompt invocation must record:

- prompt key
- prompt version
- model id
- temperature and relevant parameters
- tenant id
- session id
- transcript version or segment range
- retrieved document ids and chunk ids
- output validation result

### Tool Calling

AI tool calls must go through explicit platform tools exposed by the AI Orchestrator. Tools must be tenant-aware and permission-aware.

Allowed tool categories:

- Knowledge retrieval
- Customer/session context lookup
- Ticket draft creation
- Follow-up message draft
- Escalation recommendation

Forbidden tool behavior:

- Direct database writes from model-generated tool names
- Arbitrary HTTP calls requested by the model
- Cross-tenant lookup
- Unreviewed ticket submission when tenant policy requires human approval

### Fallback Handling

AI fallback must be explicit and user-safe.

| Failure | Fallback |
| --- | --- |
| STT unavailable | Continue call, mark transcription unavailable, attempt batch transcript from recording if allowed |
| LLM timeout | Return no-suggestion state, retry async where appropriate, offer escalation |
| RAG no results | Generate response only if allowed without KB grounding; otherwise ask clarifying question or escalate |
| Output validation failure | Retry once with repair prompt, then fail closed |
| TTS failure | Show text suggestion or escalate to human |
| Provider rate limit | Use configured fallback model/provider if approved; otherwise degrade gracefully |

### Hallucination Prevention

- Use schema-validated output.
- Require citations for knowledge-grounded suggestions.
- Apply tenant-scoped retrieval filters before vector search.
- Use confidence thresholds and escalation rules.
- Distinguish AI suggestions from agent-authored notes.
- Store prompt/model/retrieval metadata for auditability.
- Block unsupported actions rather than allowing the model to invent tools.

### AI Tenant Isolation

- Prompt context must include only data authorized for the tenant and actor.
- RAG retrieval must be tenant-scoped.
- Redis memory keys must include tenant id and session id.
- AI artifacts must include tenant id.
- Logs must not include raw prompts, transcript text, or PII by default.
- Model provider data-retention settings must align with tenant compliance requirements.

## Failure Handling

### General Strategy

- Fail closed for security and tenant isolation.
- Fail open only for non-critical assistance features where core engagement can continue safely.
- Prefer user-visible degraded states over silent failure.
- Preserve enough state for reconciliation jobs to repair incomplete workflows.

### Failure Matrix

| Area | Failure | Handling |
| --- | --- | --- |
| Session creation | Duplicate request | Idempotency key returns original result |
| Jitsi room creation | Provider/control error | Retry bounded; surface join unavailable; do not create duplicate rooms |
| Recording start | Already recording | Return current recording state |
| Recording upload | Upload/callback failure | Mark recording incomplete; retry metadata reconciliation |
| Transcript ingest | Duplicate final segment | Ignore by segment id/idempotency key |
| AI summary | LLM validation failure | Retry repair once; mark summary failed; allow manual notes |
| Ticket creation | Duplicate summary event | Idempotent ticket lookup by session id and summary id |
| Notification | Provider timeout | Retry with exponential backoff; dead-letter after max attempts |
| Analytics | Consumer lag | Scale consumers; dashboards show freshness |

## Retry Strategies

### Rules

- Retry only transient failures.
- Use bounded exponential backoff with jitter.
- Do not retry permanent validation, authorization, tenant-isolation, or schema errors.
- Put poison messages into dead-letter topics.
- Make retries idempotent.

### Suggested Defaults

| Operation | Retry Strategy |
| --- | --- |
| Internal REST call | 2 retries, short timeout, circuit breaker |
| Kafka consumer transient failure | Exponential backoff, max attempts, dead-letter |
| STT streaming reconnect | Bounded reconnect while session active |
| LLM call | Short timeout, one retry for transient failures, optional fallback model |
| Object storage upload metadata update | Retry with reconciliation job |
| Notification send | Provider-specific backoff and delivery status tracking |

## Idempotency Strategies

### Required Idempotency Points

- `POST /sessions`
- `POST /sessions/{id}/join` when room creation may be triggered
- `POST /sessions/{id}/recording/start`
- `POST /sessions/{id}/recording/stop`
- transcript final segment ingestion
- AI summary generation per transcript version
- ticket creation from AI summary
- notification send requests
- external CRM/ticketing sync

### Implementation Rules

- Public APIs use `Idempotency-Key` for repeatable commands.
- Kafka consumers use `eventId` plus domain-specific dedupe keys.
- Database constraints protect idempotency under concurrency.
- Redis idempotency windows are acceptable for short-lived UX retries but not durable business guarantees.

Example database constraint:

```sql
CREATE UNIQUE INDEX ux_tickets_tenant_session_summary
    ON tickets (tenant_id, session_id, ai_summary_id);
```

## Scaling Considerations

### Service Scaling

- Scale API Gateway and Spring Boot APIs horizontally by request volume.
- Scale Routing Service by queue volume and realtime update fan-out.
- Scale Transcript Service by concurrent sessions and STT segment throughput.
- Scale AI Orchestrator by LLM latency, request concurrency, and rate limits.
- Scale Knowledge Service ingestion workers separately from retrieval APIs.
- Scale Analytics consumers by Kafka lag and dashboard freshness.

### Jitsi Scaling

- Scale Jitsi Videobridge capacity by concurrent media sessions, bitrate, region, and network throughput.
- Keep media servers close to customers where latency matters.
- Monitor packet loss, jitter, bitrate, participant count, and bridge saturation.
- Use load balancing and region-aware room placement for enterprise scale.

### Data Scaling

- PostgreSQL tables must be indexed by tenant and primary query path.
- Transcript tables may require partitioning by time and/or tenant at scale.
- Kafka topics should be partitioned by tenant id or session id depending on ordering needs.
- Object storage lifecycle policies should enforce tenant retention.
- Vector indexes should support tenant filtering without cross-tenant result leakage.

## Required Engineering Checklists

### Architecture Checklist

- [ ] Feature maps to a documented service responsibility.
- [ ] Tenant isolation is explicit in API, persistence, cache, event, storage, vector, and logs.
- [ ] Synchronous and asynchronous boundaries are justified.
- [ ] Jitsi control remains backend-owned.
- [ ] AI output is validated and auditable.
- [ ] Failure handling and retries are defined.
- [ ] Observability includes logs, metrics, traces, and product signals.

### Flow Checklist

- [ ] Request flow is documented for user-facing actions.
- [ ] Event flow is documented for async processing.
- [ ] Media flow is separated from business workflow.
- [ ] Transcript flow handles partial and final segments.
- [ ] Recording flow enforces consent and audit.
- [ ] Escalation flow preserves AI and transcript context.

### Implementation Checklist

- [ ] APIs have contract docs and examples.
- [ ] Events have schemas and versioning.
- [ ] Database changes have migrations.
- [ ] Consumers are idempotent.
- [ ] Redis usage is non-durable unless explicitly acceptable.
- [ ] Object storage paths are tenant-scoped.
- [ ] AI prompts are versioned.
- [ ] RAG retrieval includes citations and tenant filters.
