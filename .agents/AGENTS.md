# AGENTS.md - EngageFlow

This file is the central engineering contract for this repository. It is written for Claude Code, OpenAI Codex, Cursor, AI coding agents, and senior engineers working on EngageFlow.

The repository source of truth for product and architecture scope is:

- `.agents/AGENTS.md`
- `docs/architecture/architecture.md`
- `docs/architecture/ai-engineering.md`
- `docs/standards/backend-standards.md`
- `docs/standards/frontend-standards.md`
- `.agents/workflows/`
- `.agents/skills/`

These repository-native markdown documents are authoritative for ongoing development. Do not depend on any external planning file being present.

Do not invent adjacent products, unrelated services, or speculative platform layers. Every implementation must trace back to the source architecture: a multi-tenant SaaS platform for customer voice/video engagement using Jitsi, human agents, AI agents, live transcription, summaries, knowledge-base answers, ticketing, CRM updates, analytics, and compliance controls.

## Mandatory AI Agent Operating Contract

These rules are always active. Users should not need to repeat them in feature prompts.

### Before Implementing Any Feature

1. Read `.agents/AGENTS.md`.
2. Read the relevant skill modules under `.agents/skills/`.
3. Read the relevant workflow documents under `.agents/workflows/`.
4. Validate the request against architecture boundaries.
5. Validate tenant isolation across API, persistence, cache, events, storage, vector retrieval, logs, traces, and UI state.
6. Validate observability requirements: structured logs, metrics, tracing, correlation ids, dashboards, and alerts where relevant.
7. Validate security requirements: authn, authz, RBAC, secrets handling, PII controls, consent, auditability, and secure defaults.
8. Validate testing requirements: unit, integration, contract, frontend, E2E, performance, and tenant-isolation tests as appropriate.

### When Generating Code

- Follow clean architecture and the existing repository conventions.
- Generate production-grade code only.
- Avoid placeholder implementations unless the user explicitly asks for scaffolding.
- Avoid fake mocks unless explicitly requested for tests or local adapters.
- Avoid hardcoded secrets, tokens, tenant ids, room names, provider keys, or credentials.
- Avoid tight coupling between domain, application, adapter, and infrastructure layers.
- Avoid duplicated logic; extract small domain-specific helpers only when they remove real duplication.
- Prefer composition over inheritance.
- Prefer async/event-driven architecture where it reduces coupling, latency risk, fan-out complexity, or long-running request chains.

### Required Implementation Output

Every production code change must include the relevant set of:

- Tests.
- Structured logs.
- Metrics.
- Distributed tracing.
- Input validation.
- Domain validation.
- Error handling using platform error conventions.
- Idempotency for retryable commands and consumers.
- OpenAPI annotations or contract updates for API changes.
- Event schema documentation for Kafka changes.
- Documentation updates for APIs, events, prompts, migrations, runbooks, or architecture changes.

### Never Do This

- Bypass architecture layers.
- Directly access databases from controllers.
- Hardcode tenant logic or trust tenant ids from browser request bodies.
- Mix business logic with infrastructure logic.
- Create God classes or catch-all services.
- Create overly generic abstractions that hide domain meaning.
- Create unbounded retries.
- Create blocking synchronous chains when an event-driven workflow is more appropriate.
- Persist or log raw prompts, transcripts, access tokens, Jitsi JWTs, provider credentials, or customer PII without an explicit approved requirement.

All code must be production-ready for an enterprise SaaS environment before it is considered done.

## Product Vision

### Rules

- Build a SaaS platform where businesses engage customers through voice/video calls, AI agents, human agents, live transcription, AI summaries, knowledge-base answers, ticketing, CRM updates, and analytics.
- Support entry from a web widget, mobile app, QR code, campaign link, or support link.
- Treat each customer engagement as a durable business record, not just a meeting.
- Every completed interaction must be capable of producing:
  - Transcript
  - Recording metadata
  - AI summary
  - Ticket or CRM follow-up
  - Analytics record
  - Audit trail where sensitive actions occur
- AI must assist, route, summarize, classify, and suggest. It must not silently make irreversible business decisions.
- Human handoff is a first-class product path. AI-only flows must preserve enough context for agent takeover.

### Product Actors

| Actor | Need | Platform Value |
| --- | --- | --- |
| Customer | Instant help over voice/video/chat | Fast support, no app install, multilingual assistance |
| Support Agent | Resolve issues quickly | AI suggestions, transcript, customer context, auto-notes |
| Sales Agent | Explain products and convert leads | Video consultation, proposal follow-up, lead scoring |
| Supervisor | Monitor quality and performance | Call analytics, sentiment, escalation reports |
| Admin/Founder | Run engagement at scale | Team management, automation, compliance, integrations |

### Target Use Cases

| Industry | Example Use Case |
| --- | --- |
| Insurance | Policy explanation, claims support, plan comparison, advisor handoff |
| Healthcare / Clinic | Pre-consultation triage, appointment support, post-call summary |
| Banking / Fintech | Video KYC, onboarding, loan support, fraud verification |
| EdTech | Counselling calls, course onboarding, parent/student support |
| E-commerce | High-value product consultation, returns support, live shopping |

### Examples

- A customer opens a campaign link, starts a Jitsi video session, receives AI intake, then gets escalated to a human insurance advisor with transcript and intent context.
- A support agent joins an active call and sees live transcript segments, customer profile, knowledge-base suggestions, and next-best-action.
- After the call, the system stores transcript segments, records recording metadata, generates an AI summary, creates a ticket, and publishes analytics events.

### Anti-Patterns

- Building a generic video meeting app without customer session state.
- Building a chatbot that ignores voice/video, Jitsi room lifecycle, transcript persistence, or agent handoff.
- Treating AI summaries as the only record of the call.
- Hiding escalations in ad hoc frontend state.
- Creating features that cannot be tied to a tenant, customer, session, or audit record.

### Checklist

- [ ] Does the feature improve customer engagement, agent productivity, AI assistance, compliance, analytics, or integrations?
- [ ] Does it preserve the customer-to-session-to-agent-to-outcome lifecycle?
- [ ] Does it support human handoff where AI is involved?
- [ ] Does it create or update durable records where required?
- [ ] Is tenant isolation explicit in data access, events, cache keys, logs, and APIs?

## System Overview

### Canonical Architecture Flow

```text
Customer Web/Mobile Widget
  -> API Gateway + Auth + Tenant Resolver
  -> Session Orchestrator
     -> creates engagement session
     -> generates secure Jitsi room
     -> assigns AI or human routing mode
     -> publishes lifecycle events
  -> Jitsi Layer
     -> Jitsi Meet UI embedded in web/app
     -> Jitsi Videobridge for media routing
     -> Jicofo for conference focus/control
     -> Prosody for signaling/auth
     -> Jibri for recording/streaming
     -> Jigasi or custom bot for SIP/transcription/audio bridge
  -> AI Layer
     -> STT service
     -> LLM Orchestrator
     -> RAG / Knowledge Base
     -> Sentiment + Intent service
     -> TTS service
     -> Conversation Memory
  -> Agent Workspace
     -> queue dashboard
     -> live call screen
     -> copilot suggestions
     -> transcript panel
     -> after-call workbench
  -> Data + Integrations
     -> PostgreSQL core data
     -> Redis sessions, queues, memory
     -> object storage recordings
     -> vector DB knowledge base
     -> CRM/ticketing integrations
     -> analytics warehouse
```

### Rules

- Keep media transport concerns inside the Jitsi layer. Business session state belongs in platform services.
- Treat the Session Service as the canonical source for engagement lifecycle.
- Use Kafka for cross-service facts that other services may consume asynchronously.
- Use Redis for short-lived state: session presence, routing queues, distributed locks, idempotency windows, and conversation memory snapshots.
- Use PostgreSQL for transactional state that must be queryable, auditable, and recoverable.
- Use object storage for recordings and large artifacts. Store metadata and retention state in PostgreSQL.
- Use a vector store only for knowledge retrieval. Do not use it as the source of truth for documents, tenants, users, tickets, sessions, or transcripts.
- AWS, Docker, and Kubernetes are the deployment baseline. Local development must remain container-friendly.

### Examples

Valid flow for starting a call:

```text
POST /sessions
  -> validate tenant and customer entry point
  -> create engagement_sessions row
  -> request room from Jitsi Control Service
  -> persist jitsi_rooms metadata
  -> publish engagement.session.created
  -> return session id and next action
```

Valid flow for transcript ingestion:

```text
STT segment
  -> POST /transcripts/events or Kafka transcript.segment.created
  -> validate tenant/session/speaker/timestamps
  -> persist segment
  -> publish transcript.segment.persisted
  -> update live agent UI through websocket or server-sent event channel
```

### Anti-Patterns

- Frontend directly creating Jitsi room names without backend authorization.
- Transcript segments stored only in Redis or browser memory.
- AI Orchestrator writing directly into unrelated service tables.
- Services sharing database tables through cross-module ORM access.
- Using public `meet.jit.si` as the production meeting backend.
- Treating Kafka messages as commands when they are actually historical facts.

### Checklist

- [ ] Is the bounded service responsible for the state it mutates?
- [ ] Are synchronous calls limited to user-facing request paths that need immediate response?
- [ ] Are long-running AI, recording, transcript cleanup, and analytics tasks asynchronous?
- [ ] Are lifecycle events emitted after durable persistence?
- [ ] Are Jitsi room credentials issued only through backend-controlled flows?

## Engineering Principles

### Rules

- Prefer clean architecture with explicit domain models, application use cases, adapters, and infrastructure boundaries.
- Optimize for AI-assisted development: naming must be precise, module boundaries obvious, and invariants encoded in tests.
- Preserve architectural vocabulary from this file. Use `engagement session`, `Jitsi room`, `agent assignment`, `transcript segment`, `AI summary`, `knowledge document`, and `tenant`.
- Use Java 21 and Spring Boot for backend services.
- Use React for customer widget and agent workspace.
- Use PostgreSQL, Redis, Kafka, AWS, Docker, Kubernetes, and Jitsi as the core platform technologies.
- Prefer practical scalable designs over premature distributed complexity.
- Add abstractions only when they protect a real boundary or remove repeated domain logic.
- Make failure states explicit: retries, dead-letter topics, idempotency keys, reconciliation jobs, and operator-visible metrics.
- Design for auditability where customer data, consent, AI output, recording, or access control is involved.

### Coding Expectations

- Every non-trivial backend use case must have:
  - Input command/query object
  - Tenant-aware authorization guard
  - Domain validation
  - Transaction boundary where state changes occur
  - Tests for success, rejection, and idempotency where applicable
- Every non-trivial frontend workflow must have:
  - Typed API contract
  - Loading state
  - Empty state
  - Error state
  - Permission-aware rendering
  - Test coverage for business-critical behavior
- Every async consumer must have:
  - Idempotency handling
  - Tenant validation
  - Structured logging
  - Retry policy
  - Dead-letter strategy
  - Metrics

### Examples

Good service method naming:

```java
public EngagementSessionId createCustomerSession(CreateCustomerSessionCommand command)
public JitsiJoinInfo generateJoinInfo(GenerateJoinInfoCommand command)
public AgentAssignment assignAgent(AssignAgentCommand command)
public TranscriptSegmentId recordTranscriptSegment(RecordTranscriptSegmentCommand command)
```

Good frontend naming:

```text
CustomerCallPage
AgentQueueDashboard
LiveCallWorkspace
TranscriptPanel
CopilotSuggestionPanel
AfterCallWorkbench
```

### Anti-Patterns

- `CommonService`, `Utils`, `Helper`, `Manager`, or `Processor` classes that hide domain intent.
- AI-generated DTOs with fields that do not exist in API specs or database migrations.
- Large service methods that create sessions, generate Jitsi JWTs, assign agents, call LLMs, and create tickets in one transaction.
- Boolean flags that encode lifecycle state without an enum or state machine.
- Magic strings for roles, event types, session states, AI actions, or Jitsi room status.

### Checklist

- [ ] Is the code understandable to a senior engineer without hidden tribal context?
- [ ] Can an AI coding agent locate the correct module from the naming alone?
- [ ] Are domain rules tested near the domain/application layer?
- [ ] Are infrastructure details isolated behind adapters?
- [ ] Are failure modes visible and recoverable?

## Repository Structure

The repository may start small, but new code must converge toward this structure. Do not create arbitrary top-level folders.

```text
.
|-- .agents/
|   `-- AGENTS.md
|-- docs/
|   |-- architecture/
|   |-- api/
|   |-- events/
|   |-- runbooks/
|   `-- decisions/
|-- backend/
|   |-- services/
|   |   |-- tenant-service/
|   |   |-- session-service/
|   |   |-- routing-service/
|   |   |-- jitsi-control-service/
|   |   |-- transcript-service/
|   |   |-- ai-orchestrator/
|   |   |-- knowledge-service/
|   |   |-- ticket-service/
|   |   |-- notification-service/
|   |   |-- analytics-service/
|   |   `-- compliance-service/
|   |-- shared/
|   |   |-- security/
|   |   |-- observability/
|   |   |-- events/
|   |   `-- testing/
|   `-- build-logic/
|-- frontend/
|   |-- apps/
|   |   |-- customer-widget/
|   |   `-- agent-workspace/
|   |-- packages/
|   |   |-- api-client/
|   |   |-- design-system/
|   |   `-- realtime-client/
|   `-- tests/
|-- infra/
|   |-- docker/
|   |-- kubernetes/
|   |-- helm/
|   |-- terraform/
|   `-- local/
|-- data/
|   |-- migrations/
|   `-- seeds/
`-- scripts/
```

### Rules

- Put deployable Spring Boot services under `backend/services/{service-name}`.
- Put shared Java libraries under `backend/shared`, but keep them small and infrastructure-oriented.
- Do not place domain logic in shared libraries unless the domain truly spans services.
- Put React applications under `frontend/apps`.
- Put reusable frontend libraries under `frontend/packages`.
- Put API contracts, event schemas, and decision records under `docs`.
- Put Docker Compose and local developer dependencies under `infra/local` or `infra/docker`.
- Put Kubernetes manifests, Helm charts, and Terraform under `infra`.
- Put Flyway or Liquibase migrations next to the service that owns the database schema, or under `data/migrations/{service-name}` if a central migration directory is adopted.

### Examples

Backend service package structure:

```text
backend/services/session-service/src/main/java/com/cx/session/
|-- domain/
|   |-- EngagementSession.java
|   |-- EngagementSessionStatus.java
|   `-- SessionStartedEvent.java
|-- application/
|   |-- CreateCustomerSessionUseCase.java
|   |-- GenerateJoinInfoUseCase.java
|   `-- AssignSessionModeUseCase.java
|-- adapter/
|   |-- in/
|   |   |-- rest/
|   |   `-- kafka/
|   `-- out/
|       |-- persistence/
|       |-- jitsi/
|       `-- events/
`-- config/
```

Frontend application structure:

```text
frontend/apps/agent-workspace/src/
|-- app/
|-- features/
|   |-- queue/
|   |-- live-call/
|   |-- transcript/
|   |-- copilot/
|   `-- after-call/
|-- shared/
|   |-- auth/
|   |-- tenant/
|   |-- api/
|   `-- observability/
`-- test/
```

### Anti-Patterns

- A single `backend/src/main/java` monolith containing all service responsibilities without boundaries.
- Putting generated API clients inside feature folders without versioning.
- Creating `misc`, `common`, `new-service`, `ai-stuff`, or `experiments` folders for production code.
- Placing Terraform, Helm, and application code in the same folder.
- Adding documents outside `docs` or `.agents` unless they are tool-required files such as `README.md`.

### Checklist

- [ ] Does the file live under the correct bounded service or frontend app?
- [ ] Is the package path aligned with the service name and responsibility?
- [ ] Are contracts and schemas documented under `docs`?
- [ ] Is generated code clearly separated from handwritten code?
- [ ] Are local-only scripts isolated from production deployment definitions?

## Service Responsibilities

### Canonical Services

| Service | Responsibility |
| --- | --- |
| Tenant Service | Organizations, users, roles, settings, domains, branding |
| Session Service | Customer engagement session lifecycle and room mapping |
| Routing Service | Agent availability, queue logic, skill routing, escalation |
| Jitsi Control Service | Room creation, JWT generation, Jitsi events, recording control |
| Transcript Service | Real-time and post-call speech-to-text storage |
| AI Orchestrator | LLM calls, prompt templates, tool calls, output validation |
| Knowledge Service | Document ingestion, embeddings, retrieval, citations |
| Ticket Service | Auto-create tickets, assign category, priority, SLA |
| Notification Service | Email, SMS, WhatsApp, in-app notifications |
| Analytics Service | KPIs, dashboards, call quality, AI containment, CSAT |
| Compliance Service | Consent, retention, audit logs, PII controls |

### Rules

- A service owns its writes. Other services access state through APIs, events, or read models.
- Each service must expose health, readiness, metrics, and build info endpoints.
- Each service must define its inbound APIs and outbound dependencies in `docs/architecture` or `docs/api`.
- Services must not call each other in cycles.
- Long-running operations must publish events and return accepted/progress state instead of blocking user requests.
- Services must document owned tables, events published, events consumed, and external integrations.

### Responsibility Boundaries

- Tenant Service owns tenant identity and configuration. It does not create engagement sessions.
- Session Service owns engagement lifecycle. It does not generate LLM summaries.
- Routing Service owns queue and agent assignment decisions. It does not manage Jitsi JWT signing.
- Jitsi Control Service owns room credentials, recording control, and Jitsi event normalization. It does not own customer profiles.
- Transcript Service owns transcript segment persistence and transcript cleanup. It does not own AI suggestions.
- AI Orchestrator owns LLM prompts, model routing, tool invocation, output validation, and AI policy enforcement. It does not own knowledge document storage.
- Knowledge Service owns ingestion, chunking, embeddings, retrieval, metadata, and citations. It does not own ticket creation.
- Ticket Service owns ticket lifecycle, SLA, priority, category, and downstream CRM/ticketing sync.
- Notification Service owns outbound communication channels and delivery tracking.
- Analytics Service owns KPI aggregation and dashboard read models.
- Compliance Service owns consent, retention, audit logs, PII controls, and policy evidence.

### Examples

Correct service interaction:

```text
Session Service publishes engagement.session.completed
Transcript Service finalizes transcript and publishes transcript.finalized
AI Orchestrator consumes transcript.finalized and publishes ai.summary.generated
Ticket Service consumes ai.summary.generated and creates a ticket if policy allows
Analytics Service consumes all lifecycle facts for KPI aggregation
```

Incorrect service interaction:

```text
Session Service directly calls LLM, writes ai_summaries, creates ticket, and emails customer
```

### Anti-Patterns

- A service updating another service's table.
- Adding a new service because a class became large before clarifying domain ownership.
- Duplicating tenant/user/role logic inside each service.
- Letting Jitsi callback payloads leak directly into domain models.
- Letting AI Orchestrator create domain records outside its responsibility.

### Checklist

- [ ] Is service ownership clear?
- [ ] Is the write model owned by exactly one service?
- [ ] Are cross-service interactions documented?
- [ ] Are events named as facts, not vague notifications?
- [ ] Are adapters translating external payloads into domain commands/events?

## Multi-Tenancy Rules

### Rules

- Every tenant-scoped table must include `tenant_id`.
- Every tenant-scoped API must resolve tenant from authenticated context, verified domain, or signed entry token.
- Never trust `tenantId` supplied by a browser request unless it is verified against auth context.
- Tenant isolation must exist in:
  - PostgreSQL queries
  - Redis keys
  - Kafka event payloads and headers
  - Object storage paths
  - Vector DB namespaces or metadata filters
  - Logs and traces
  - Metrics labels where cardinality is safe
  - Jitsi room naming and JWT claims
- Tenant-specific branding, domains, settings, retention policies, and integrations belong to Tenant Service or tenant configuration read models.
- Cross-tenant analytics must use explicit privileged service paths and must never expose raw customer PII by default.

### Database Expectations

```sql
CREATE TABLE engagement_sessions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    customer_id UUID NOT NULL,
    status TEXT NOT NULL,
    channel TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_engagement_sessions_tenant_status
    ON engagement_sessions (tenant_id, status, created_at DESC);
```

### Redis Key Convention

```text
tenant:{tenantId}:session:{sessionId}:presence
tenant:{tenantId}:routing:queue:{queueId}
tenant:{tenantId}:conversation:{sessionId}:memory
tenant:{tenantId}:idempotency:{operation}:{key}
```

### Kafka Header Convention

```text
x-tenant-id: UUID
x-correlation-id: UUID
x-causation-id: UUID
x-session-id: UUID when applicable
x-schema-version: integer
```

### Jitsi Rules

- Jitsi room names must not expose customer PII, phone numbers, email addresses, or company secrets.
- Room names must include an opaque session reference and tenant-safe prefix.
- Jitsi JWT claims must include tenant/session context and least-privilege participant role.
- Agent join tokens and customer join tokens must have different permissions and expirations.

### Examples

Valid object storage path:

```text
s3://cx-recordings/{environment}/tenant/{tenantId}/session/{sessionId}/recording/{recordingId}.mp4
```

Valid vector retrieval filter:

```json
{
  "tenantId": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538",
  "documentStatus": "ACTIVE",
  "allowedAudience": ["AGENT_COPILOT"]
}
```

### Anti-Patterns

- Global Jitsi room names like `support-room-1`.
- Redis keys like `session:{sessionId}` without tenant scope.
- Kafka events without tenant id.
- Vector search across all documents followed by application-side filtering.
- Admin APIs that accept arbitrary tenant id without privileged authorization and audit logging.
- Logs containing transcript text, raw prompts, access tokens, or customer contact details.

### Checklist

- [ ] Is `tenant_id` present and indexed on tenant-scoped tables?
- [ ] Is tenant context enforced in repositories, not left to controller discipline?
- [ ] Are cache keys tenant-scoped?
- [ ] Are events tenant-scoped?
- [ ] Are object storage paths tenant-scoped?
- [ ] Are AI retrieval queries tenant-scoped before retrieval?

## API Standards

### Initial API Surface

| API | Purpose |
| --- | --- |
| `POST /sessions` | Create customer engagement session |
| `GET /sessions/{id}` | Fetch session details |
| `POST /sessions/{id}/join` | Generate Jitsi join information |
| `POST /sessions/{id}/assign-agent` | Assign human agent |
| `POST /sessions/{id}/escalate` | Escalate AI session to human |
| `POST /sessions/{id}/recording/start` | Start recording |
| `POST /sessions/{id}/recording/stop` | Stop recording |
| `POST /transcripts/events` | Receive transcript segment |
| `POST /ai/suggest` | Get live agent suggestion |
| `POST /ai/summary` | Generate post-call summary |
| `POST /tickets` | Create ticket |
| `POST /kb/documents` | Upload knowledge-base document |

### Rules

- APIs must be tenant-aware, authenticated where required, and versioned when exposed outside the internal network.
- Use REST for request/response operations that are naturally synchronous.
- Use Kafka events for lifecycle facts, async pipelines, analytics, and fan-out.
- Use WebSocket or Server-Sent Events for live agent workspace updates.
- Use idempotency keys for session creation, recording start/stop, ticket creation, notifications, and external integration writes.
- Use structured error responses with stable machine-readable codes.
- Do not expose internal Jitsi implementation details beyond join information required by clients.
- Do not return raw AI provider responses to clients. Return validated platform DTOs.

### API Naming

- Resource names must be plural nouns: `/sessions`, `/tickets`, `/kb/documents`.
- Actions are allowed only for domain actions that are not simple CRUD: `/join`, `/escalate`, `/recording/start`.
- Prefer domain IDs over external provider IDs in public APIs.
- Use `camelCase` in JSON fields.
- Use ISO-8601 timestamps with timezone.
- Use UUIDs for platform identifiers.

### Error Shape

```json
{
  "error": {
    "code": "SESSION_NOT_JOINABLE",
    "message": "The engagement session cannot be joined in its current state.",
    "correlationId": "2b781a70-6726-4a65-a003-22ad4b89bdb7",
    "details": {
      "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84"
    }
  }
}
```

### Example Request

```http
POST /sessions
Content-Type: application/json
Authorization: Bearer <token>
Idempotency-Key: create-session-01HR...

{
  "entryPoint": "WEB_WIDGET",
  "customer": {
    "externalRef": "crm-contact-39291",
    "displayName": "Asha Patil"
  },
  "intentHint": "insurance_policy_explanation",
  "preferredLanguage": "en-IN"
}
```

### Example Response

```json
{
  "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
  "status": "WAITING_FOR_ROUTING",
  "routingMode": "AI_FIRST",
  "createdAt": "2026-05-28T10:15:30Z"
}
```

### Anti-Patterns

- `POST /doThing`
- Returning `200 OK` for validation failures.
- Exposing stack traces or provider errors to clients.
- Embedding tenant id in URLs for normal tenant-scoped user requests.
- Adding frontend-only fields to backend API responses without contract updates.
- Calling `/ai/suggest` from unauthenticated public clients.

### Checklist

- [ ] Is the API documented in OpenAPI or equivalent contract docs?
- [ ] Are auth, tenant resolution, and role checks specified?
- [ ] Is the error model stable?
- [ ] Is idempotency required and implemented where repeated calls are likely?
- [ ] Are request and response examples included?
- [ ] Are contract tests updated?

## Event-Driven Architecture Standards

### Rules

- Events represent facts that already happened.
- Commands request work; do not name Kafka events as commands.
- Publish events after committing the source-of-truth state.
- Use an outbox pattern for database-backed services that publish Kafka events.
- Consumers must be idempotent.
- Every event must include tenant id, event id, event type, schema version, occurred timestamp, correlation id, causation id, and producer name.
- Event schemas must be versioned and documented under `docs/events`.
- Use dead-letter topics for poison messages.
- Use retries with bounded backoff. Do not retry permanent validation failures forever.
- Do not use Kafka as a transactional database.

### Event Naming

Use lowercase dot-separated names:

```text
engagement.session.created
engagement.session.joined
engagement.session.escalated
engagement.session.completed
jitsi.room.created
jitsi.recording.started
jitsi.recording.completed
transcript.segment.created
transcript.finalized
ai.suggestion.generated
ai.summary.generated
ticket.created
knowledge.document.ingested
compliance.consent.recorded
```

### Event Envelope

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

### Consumer Expectations

```java
public void handle(EngagementSessionCompletedEvent event) {
    tenantGuard.requireTenant(event.tenantId());
    if (processedEventRepository.exists(event.eventId())) {
        return;
    }

    analyticsUseCase.recordCompletedSession(event);
    processedEventRepository.markProcessed(event.eventId());
}
```

### Anti-Patterns

- Publishing `startRecording` as an event instead of a command/request.
- Using one topic called `events` for all services without ownership.
- Consumers depending on undocumented payload fields.
- Breaking schema compatibility without version bump.
- Publishing events before database commit.
- Retrying malformed messages until the consumer is unavailable.

### Checklist

- [ ] Is the event a fact?
- [ ] Is the schema documented and versioned?
- [ ] Is tenant id included in the envelope and headers?
- [ ] Is the producer using outbox or equivalent atomic publish strategy?
- [ ] Is the consumer idempotent?
- [ ] Are retry and dead-letter behaviors defined?

## Database Design Rules

### Suggested Database Model

| Table | Purpose |
| --- | --- |
| `tenants` | Business accounts using the platform |
| `users` | Agents, supervisors, admins |
| `customers` | End customers and contact details |
| `engagement_sessions` | Every call/chat/video session |
| `jitsi_rooms` | Room names, JWT metadata, start/end time, room status |
| `agent_assignments` | Which agent handled which session |
| `transcripts` | Segment-level transcript with speaker and timestamp |
| `recordings` | Recording URL, duration, storage path, retention status |
| `ai_summaries` | Summary, issue, sentiment, action items, follow-up |
| `tickets` | Support/sales tickets generated from sessions |
| `kb_documents` | Uploaded knowledge base files/pages |
| `kb_chunks` | Vectorized chunks with metadata |
| `audit_logs` | Security and compliance actions |

### Rules

- Use migrations for every schema change. No manual database edits in production.
- Prefer UUID primary keys for public platform entities.
- Include `tenant_id` on all tenant-scoped tables.
- Include `created_at` and `updated_at` on mutable entities.
- Use optimistic locking where concurrent updates are expected.
- Use explicit status enums or constrained text values for lifecycle state.
- Store transcript as segment-level rows with speaker, timestamp range, confidence, source, and session id.
- Store recording metadata in PostgreSQL and binary recordings in object storage.
- Store AI outputs as structured JSON plus normalized fields needed for querying.
- Store prompt version, model id, retrieval document ids, and validation status for AI-generated summaries and suggestions.
- Do not store secrets, raw provider tokens, or unredacted credentials in PostgreSQL.

### Entity Expectations

`engagement_sessions` must support lifecycle queries:

```sql
CREATE TABLE engagement_sessions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    customer_id UUID NOT NULL,
    entry_point TEXT NOT NULL,
    routing_mode TEXT NOT NULL,
    status TEXT NOT NULL,
    preferred_language TEXT,
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);
```

`transcripts` must be segment-level:

```sql
CREATE TABLE transcripts (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL,
    speaker_type TEXT NOT NULL,
    speaker_ref TEXT,
    start_ms BIGINT NOT NULL,
    end_ms BIGINT NOT NULL,
    text TEXT NOT NULL,
    language TEXT,
    confidence NUMERIC(5,4),
    source TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
```

### Migration Expectations

- Migration names must describe domain intent:

```text
V202605280915__create_engagement_session_tables.sql
V202605281030__add_transcript_segment_confidence.sql
```

- Migrations must be backward compatible during rolling deployments where possible.
- Destructive changes require a documented migration plan.

### Anti-Patterns

- A single `sessions` table storing JSON blobs for every subsystem.
- Storing live routing queues only in PostgreSQL.
- Storing recordings directly in PostgreSQL.
- Omitting tenant id because the entity is reachable through another table.
- Using ORM lazy loading across service boundaries.
- Letting AI-generated JSON become the only searchable representation of summaries or tickets.

### Checklist

- [ ] Does each table have one owning service?
- [ ] Is tenant id present and indexed where required?
- [ ] Are lifecycle states explicit and constrained?
- [ ] Are high-cardinality query paths indexed?
- [ ] Are PII, retention, and deletion requirements considered?
- [ ] Is the migration safe for existing data?

## AI Engineering Standards

### Scope

The AI layer includes:

- STT service
- LLM Orchestrator
- RAG / Knowledge Service
- Sentiment + Intent service
- TTS service
- Conversation Memory
- Agent Copilot suggestions
- AI voice loop using STT -> LLM -> TTS
- Bot-to-human escalation
- Multilingual support, including Hindi, English, and Marathi

### Rules

- AI features must be deterministic at the integration boundary even when model output is probabilistic.
- Prompts must be versioned.
- LLM outputs used by the system must be validated against strict schemas.
- AI Orchestrator must not expose provider-specific response shapes to other services.
- RAG responses must include citations or retrieval references when knowledge-base content is used.
- Retrieval must be tenant-scoped before vector search.
- Conversation memory in Redis must be short-lived and reconstructable from durable records where possible.
- Do not store raw chain-of-thought or hidden model reasoning.
- Do not log full prompts, transcripts, or customer PII by default.
- AI suggestions must be presented as suggestions, not authoritative facts.
- Human escalation must include transcript, detected intent, sentiment, customer context, and AI actions already taken.
- STT, LLM, and TTS loops must have latency budgets, cancellation, and interruption handling.

### Prompt Versioning

Store prompt metadata with every AI artifact:

```json
{
  "promptKey": "post_call_summary",
  "promptVersion": "2026-05-28.1",
  "model": "provider-model-id",
  "temperature": 0.2,
  "inputRefs": {
    "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
    "transcriptVersion": 3
  }
}
```

### Structured Output Example

```json
{
  "summary": "Customer asked about policy coverage and premium payment options.",
  "issueType": "POLICY_EXPLANATION",
  "sentiment": "NEUTRAL",
  "actionItems": [
    {
      "owner": "AGENT",
      "description": "Send premium comparison PDF.",
      "dueDate": "2026-05-29"
    }
  ],
  "followUpMessage": "Thank you for speaking with us. We will send the premium comparison shortly.",
  "confidence": 0.86
}
```

### RAG Pipeline Rules

- Ingest documents through Knowledge Service only.
- Extract text, normalize metadata, chunk deterministically, embed with versioned embedding model, and store chunk metadata.
- Track document version, chunk version, embedding model, tenant id, source URI, visibility, and ingestion status.
- Retrieval must filter by tenant id, document status, and audience before returning results to the LLM.
- Include citations in agent copilot responses when suggestions use knowledge-base content.
- Re-ingestion must not orphan old chunks without version and status metadata.

### Agent Copilot Rules

- Suggestions must include:
  - Suggested response
  - Reason or evidence
  - Source citations when retrieved from knowledge base
  - Confidence or risk indicator
  - Safe fallback when context is insufficient
- The UI must clearly distinguish AI suggestion from customer transcript and agent-written notes.
- Agents must be able to ignore or edit AI suggestions.

### STT / TTS Rules

- Transcript segments must preserve speaker, timestamp, confidence, language, and source.
- Streaming STT must handle partial and final segments distinctly.
- TTS output must be interruptible when customer or agent speaks.
- AI voice participation must be represented as a participant in session state and transcript.

### Anti-Patterns

- Free-form LLM output directly inserted into tickets.
- AI Orchestrator querying vector DB without tenant filters.
- Prompt text embedded only inside code with no version metadata.
- Logging full transcripts to application logs.
- Using AI to decide escalation without recording confidence, reason, and policy.
- Treating embeddings as source documents.
- Silent AI actions inside a customer call without event or audit trace.

### Checklist

- [ ] Is the prompt versioned?
- [ ] Is model output schema-validated?
- [ ] Are tenant-scoped retrieval filters applied before vector search?
- [ ] Are citations available for knowledge-based answers?
- [ ] Are AI artifacts linked to session, transcript, prompt, and model metadata?
- [ ] Are PII and transcript logging controls enforced?
- [ ] Can a human agent understand and override the AI suggestion?

## Security Standards

### Rules

- Use least privilege across users, services, Jitsi roles, AWS IAM, database accounts, Kafka ACLs, and Kubernetes service accounts.
- Authenticate every non-public API. Public customer entry must use signed, scoped, expiring tokens.
- Authorize by tenant, role, and resource relationship.
- Enforce consent before recording, transcription, or AI processing where required by tenant policy.
- Store secrets only in approved secret managers or local development secret files excluded from Git.
- Encrypt sensitive data in transit and at rest.
- Never log access tokens, refresh tokens, Jitsi JWTs, API keys, transcript text, or raw prompts.
- Use audit logs for consent, recording start/stop, access to recordings, export, deletion, admin changes, role changes, and retention changes.
- Validate all webhooks and callbacks from Jitsi-related components and external providers.
- Apply rate limits to public entry points, AI endpoints, upload endpoints, and notification APIs.
- Enforce file type, size, malware scanning, and tenant ownership for knowledge-base uploads.

### Authorization Examples

```text
CUSTOMER_PARTICIPANT:
  - join own session with signed token
  - cannot access agent notes
  - cannot fetch other sessions

AGENT:
  - view assigned queue and assigned sessions
  - join assigned sessions
  - view transcript and copilot for assigned sessions
  - create after-call notes

SUPERVISOR:
  - view team sessions and analytics
  - monitor quality
  - review summaries and escalations

ADMIN:
  - manage tenant settings, users, domains, branding, integrations
  - configure retention and compliance policy
```

### Secure Jitsi Rules

- Generate room credentials only through Jitsi Control Service.
- JWT expiry must be short and role-specific.
- Recording start/stop must be authorized and audited.
- Jibri recording artifacts must land in tenant-scoped object storage paths.
- Do not expose Prosody, Jicofo, JVB, Jibri, or Jigasi admin surfaces publicly.

### Anti-Patterns

- Client-side room creation with predictable room names.
- One global service token reused across all integrations.
- Tenant admin APIs without audit logs.
- Storing customer PII in metrics labels.
- Returning signed recording URLs with long expiration.
- Allowing AI endpoints to accept arbitrary prompt text from public users.

### Checklist

- [ ] Are authn and authz explicit?
- [ ] Is tenant isolation enforced?
- [ ] Are secrets excluded from source control?
- [ ] Are recording/transcription/AI consent requirements implemented?
- [ ] Are sensitive actions audited?
- [ ] Are uploads scanned and constrained?
- [ ] Are signed URLs and tokens short-lived?

## Frontend Standards

### Scope

Frontend applications include:

- Customer web/mobile widget
- Customer call page
- Agent dashboard
- Live call screen
- Copilot suggestions
- Transcript panel
- After-call workbench
- Supervisor/admin dashboards

### Rules

- Use React with TypeScript.
- Keep customer-facing and agent-facing apps separated unless a shared package is clearly justified.
- Use generated or typed API clients. Do not hand-build untyped fetch payloads across the app.
- Model session, routing, call, transcript, and AI suggestion states explicitly.
- Use Jitsi IFrame API through a dedicated adapter component or hook.
- Do not scatter Jitsi command/event handling throughout UI components.
- Real-time updates must reconcile with server state and handle reconnects.
- UI must distinguish:
  - customer speech
  - agent speech
  - AI participant speech
  - AI suggestion
  - system event
- AI suggestions must be editable or dismissible by agents.
- Do not show internal IDs unless useful for support/debug views.
- Do not render transcript or PII in browser logs.

### Component Expectations

```text
CustomerCallPage
  - validates signed entry token
  - requests join information
  - embeds Jitsi Meet
  - shows consent state
  - handles reconnect and end-call state

AgentQueueDashboard
  - shows live queue
  - shows assigned sessions
  - handles availability state
  - supports skill-based routing context

LiveCallWorkspace
  - embeds or controls Jitsi session
  - shows transcript panel
  - shows customer context
  - shows copilot suggestions
  - supports escalation and after-call workflow
```

### State Modeling Example

```ts
type EngagementSessionStatus =
  | "CREATED"
  | "WAITING_FOR_ROUTING"
  | "AI_ACTIVE"
  | "WAITING_FOR_AGENT"
  | "AGENT_ACTIVE"
  | "WRAP_UP"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";
```

### Jitsi Adapter Example

```ts
export interface JitsiJoinInfo {
  roomName: string;
  jwt: string;
  domain: string;
  displayName: string;
  participantRole: "CUSTOMER" | "AGENT" | "AI_BOT" | "SUPERVISOR";
}
```

### Anti-Patterns

- UI components creating room names or JWT claims.
- Calling LLM endpoints directly from customer-facing pages.
- Storing transcript text in localStorage.
- Treating real-time events as the only source of truth.
- Coupling Jitsi IFrame API calls to unrelated agent workspace components.
- Hiding failed AI suggestions or transcript ingestion errors from agent workflows.

### Checklist

- [ ] Are API contracts typed?
- [ ] Are loading, empty, error, and reconnect states handled?
- [ ] Is Jitsi integration isolated behind an adapter?
- [ ] Are role-based UI permissions enforced?
- [ ] Are transcript and AI data handled without unsafe browser logging?
- [ ] Are accessibility and keyboard navigation considered for agent workflows?

## Backend Standards

### Rules

- Use Java 21 and Spring Boot.
- Prefer explicit application services/use cases over fat controllers or entity-driven business logic.
- Use constructor injection.
- Validate input at the API boundary and enforce invariants in the domain/application layer.
- Use transactions around a single aggregate or consistency boundary.
- Publish events through outbox after state changes.
- Use MapStruct or explicit mappers for DTO mapping when mapping is non-trivial.
- Use Testcontainers for PostgreSQL, Redis, and Kafka integration tests.
- Use Resilience4j or equivalent for timeouts, retries, circuit breakers, and bulkheads around external services.
- Use OpenTelemetry-compatible tracing and structured logs.
- Do not use provider SDKs directly inside domain or application layers.

### Package Expectations

```text
domain
  - entities, value objects, enums, domain events, domain services
application
  - use cases, commands, queries, ports
adapter.in
  - REST controllers, Kafka consumers, webhook controllers
adapter.out
  - persistence, Kafka producers, Jitsi clients, AI provider clients, storage clients
config
  - Spring configuration only
```

### Controller Example

```java
@RestController
@RequestMapping("/sessions")
final class SessionController {
    private final CreateCustomerSessionUseCase createCustomerSession;

    SessionController(CreateCustomerSessionUseCase createCustomerSession) {
        this.createCustomerSession = createCustomerSession;
    }

    @PostMapping
    ResponseEntity<CreateSessionResponse> create(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateSessionRequest request,
            AuthenticatedTenant tenant) {
        var command = request.toCommand(tenant.tenantId(), idempotencyKey);
        var result = createCustomerSession.handle(command);
        return ResponseEntity.status(HttpStatus.CREATED).body(CreateSessionResponse.from(result));
    }
}
```

### Persistence Rules

- Repositories must enforce tenant filters.
- Do not expose JPA entities as API DTOs.
- Do not leak persistence exceptions directly to controllers.
- Use database constraints for invariants that must survive concurrent writes.
- Use optimistic locking for session and agent assignment state transitions.

### Anti-Patterns

- `@Transactional` on controllers.
- Business logic inside JPA entity setters.
- Async consumers without idempotency checks.
- Swallowing provider errors and returning generic success.
- Catching `Exception` and mapping everything to `500`.
- Shared mutable static state for tenant/session context.

### Checklist

- [ ] Are controllers thin?
- [ ] Are use cases explicit?
- [ ] Are domain invariants tested?
- [ ] Are external integrations behind ports/adapters?
- [ ] Are transactions scoped correctly?
- [ ] Are tenant filters enforced in repositories?
- [ ] Are provider failures mapped to actionable platform errors?

## Observability Standards

### Rules

- Every service must emit structured logs, metrics, and traces.
- Every request, event, and async job must carry correlation id and tenant context.
- Logs must be JSON in production.
- Metrics must avoid high-cardinality labels such as customer email, phone, transcript text, room name, or prompt text.
- Traces must cover API requests, Kafka processing, database calls, Redis calls, external providers, Jitsi control calls, object storage, and AI provider calls.
- Dashboard coverage must include the product KPIs from the source architecture.
- Alerts must be tied to user impact or operational risk, not just resource usage.

### Product KPIs

- Average response time
- Average handle time
- First contact resolution
- AI containment rate
- Escalation rate
- Customer satisfaction score
- Call quality score
- Transcript accuracy
- Agent productivity
- Cost per resolved session
- Lead conversion rate for sales calls

### Technical Metrics

```text
http.server.duration
kafka.consumer.lag
kafka.consumer.failures
session.created.count
session.escalated.count
jitsi.room.create.duration
jitsi.recording.failures
transcript.segment.latency
ai.suggestion.duration
ai.summary.validation.failures
rag.retrieval.duration
rag.no_citation.count
ticket.creation.failures
notification.delivery.failures
```

### Log Fields

```json
{
  "timestamp": "2026-05-28T10:15:30Z",
  "level": "INFO",
  "service": "session-service",
  "tenantId": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538",
  "correlationId": "2b781a70-6726-4a65-a003-22ad4b89bdb7",
  "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
  "event": "engagement.session.created"
}
```

### Anti-Patterns

- Logging full transcript segments in production logs.
- Metrics labeled by `sessionId`, `customerId`, email, phone, or raw room name.
- Background workers without trace propagation.
- Alerts that fire on every expected retry.
- Dashboards that only show CPU and memory while ignoring session, AI, recording, and transcript health.

### Checklist

- [ ] Are logs structured and scrubbed?
- [ ] Are traces propagated across sync and async boundaries?
- [ ] Are product KPIs instrumented?
- [ ] Are AI cost, latency, validation, and failure metrics visible?
- [ ] Are Jitsi room quality and recording failures observable?
- [ ] Are dashboards and alerts documented in runbooks?

## Testing Standards

### Rules

- Tests must protect domain behavior, service contracts, tenant isolation, security, event processing, and AI output validation.
- Use unit tests for pure domain logic.
- Use integration tests with Testcontainers for PostgreSQL, Redis, Kafka, and critical adapters.
- Use contract tests for public APIs and event schemas.
- Use frontend component tests for workflow states and permission rendering.
- Use E2E tests for critical journeys:
  - customer creates and joins session
  - agent joins and handles session
  - AI-to-human escalation
  - recording lifecycle
  - transcript ingestion
  - post-call summary and ticket creation
- AI tests must use deterministic fixtures and schema validation. Do not require live provider calls for normal CI.
- Security tests must include tenant isolation and role-based access checks.

### Test Naming

```text
shouldCreateCustomerSessionWhenEntryTokenIsValid
shouldRejectJoinWhenSessionBelongsToAnotherTenant
shouldPublishSessionCreatedEventAfterCommit
shouldIgnoreDuplicateTranscriptSegmentEvent
shouldValidateAiSummarySchemaBeforePersisting
```

### Backend Test Layers

```text
domain test
  -> no Spring context
application test
  -> mocked ports
adapter integration test
  -> Testcontainers / WireMock
contract test
  -> OpenAPI and event schema compatibility
end-to-end smoke test
  -> minimal deployed stack
```

### AI Test Expectations

- Fixture transcripts must include multi-speaker, multilingual, noisy, and incomplete segments.
- Summary generation must validate required fields, enum values, confidence, and action item structure.
- RAG tests must verify tenant isolation and citation presence.
- Prompt changes must update expected schema tests and prompt version metadata.

### Anti-Patterns

- Only testing controllers with mocked everything.
- Tests that depend on execution order.
- Live LLM calls in every pull request.
- Snapshot tests that approve hallucinated API fields.
- Tenant isolation tests that only check happy paths.
- Ignoring Kafka duplicate delivery in consumers.

### Checklist

- [ ] Are domain invariants covered?
- [ ] Are tenant isolation failures tested?
- [ ] Are API contracts tested?
- [ ] Are event schemas and consumers tested?
- [ ] Are async retries and duplicate delivery tested?
- [ ] Are AI outputs schema-validated with fixtures?
- [ ] Are frontend critical states tested?

## CI/CD Standards

### Rules

- CI must run on every pull request.
- CI must fail on formatting, lint, test, contract, migration, container build, and security scan failures.
- Deployments must be repeatable from Git SHA.
- Container images must be immutable and tagged with Git SHA.
- Database migrations must run through controlled deployment steps.
- Rollbacks must account for database compatibility and event schema compatibility.
- CI should not require live Jitsi, live AI providers, or production AWS resources for normal pull requests.
- Use environment-specific configuration through environment variables, Kubernetes secrets, or secret managers.

### Minimum PR Pipeline

```text
1. formatting and lint
2. unit tests
3. integration tests with containers
4. API contract validation
5. event schema compatibility validation
6. database migration validation
7. frontend typecheck and tests
8. container build
9. dependency and container vulnerability scan
10. IaC validation where infra changes exist
```

### Deployment Expectations

- Use Docker images for services and frontend apps.
- Use Kubernetes for runtime orchestration.
- Use Helm or equivalent templating for Kubernetes manifests.
- Use readiness and liveness probes.
- Use graceful shutdown for HTTP servers and Kafka consumers.
- Use progressive delivery where user impact is high.

### Anti-Patterns

- Deploying from a developer machine.
- Mutable `latest` tags in production.
- Running migrations manually through database consoles.
- CI that skips integration tests for event consumers.
- Secrets committed into Helm values, Dockerfiles, or frontend bundles.
- Releasing event schema breaking changes without compatible consumers.

### Checklist

- [ ] Does CI validate code, contracts, migrations, containers, and security?
- [ ] Are deployment artifacts immutable?
- [ ] Are migrations backward compatible?
- [ ] Are probes and graceful shutdown configured?
- [ ] Are secrets injected securely?
- [ ] Is rollback behavior understood?

## Infrastructure Standards

### Rules

- Use AWS as the production cloud baseline.
- Use Docker for local and deployable artifacts.
- Use Kubernetes for service runtime.
- Keep local development reproducible with Docker Compose or equivalent.
- Separate application, media, data, and observability infrastructure concerns.
- Jitsi production deployment must use managed service or self-hosted infrastructure, not public `meet.jit.si`.
- Secure Jitsi components:
  - Jitsi Meet for embedded UI
  - Jitsi Videobridge for media routing
  - Jicofo for conference focus/control
  - Prosody for signaling/auth
  - Jibri for recording/streaming
  - Jigasi or custom bot for SIP/transcription/audio bridge
- Object storage must use tenant-scoped paths, lifecycle policies, retention controls, and restricted access.
- Kafka, PostgreSQL, Redis, vector DB, and object storage must have backup, monitoring, and disaster recovery plans appropriate to data criticality.

### Kubernetes Expectations

- Each service must define:
  - Deployment
  - Service
  - ConfigMap
  - Secret references
  - HorizontalPodAutoscaler where appropriate
  - PodDisruptionBudget for critical services
  - NetworkPolicy where supported
  - ServiceAccount with least privilege
  - Liveness and readiness probes
- Resource requests and limits must be explicit.
- AI workers, transcript workers, and analytics consumers must scale independently from request/response APIs.

### AWS Expectations

- Use S3 or compatible object storage for recordings and uploaded knowledge documents.
- Use IAM roles with least privilege.
- Use managed PostgreSQL, Redis, and Kafka-compatible services where appropriate for enterprise SaaS reliability.
- Use private networking for databases, Kafka, Redis, and Jitsi internals.
- Use CDN and WAF for public customer widget and frontend assets where appropriate.

### Anti-Patterns

- One Kubernetes namespace for every environment without isolation.
- Publicly exposing databases, Redis, Kafka, or Jitsi admin interfaces.
- Running AI workers in the same pod as latency-sensitive API servers.
- Storing recordings on ephemeral pod disks.
- Manual changes in cloud consoles without IaC.
- One global bucket path for all tenants.

### Checklist

- [ ] Is infrastructure declared as code?
- [ ] Are services independently scalable?
- [ ] Are Jitsi media components production-ready?
- [ ] Are data stores private, backed up, and monitored?
- [ ] Are recording and document storage paths tenant-scoped?
- [ ] Are secrets managed outside source control?

## Git Workflow

### Rules

- Keep changes small and reviewable.
- Use feature branches for implementation work.
- Prefer branch names that identify the subsystem and goal.
- Commit generated lockfiles only when dependencies actually changed.
- Do not mix unrelated refactors with feature work.
- Do not rewrite shared history without explicit team agreement.
- Every pull request must reference the product area or architectural responsibility it touches.
- AI coding agents must summarize changed files, tests run, and risks in handoff notes.

### Branch Naming

```text
feature/session-service-create-session
feature/jitsi-control-join-info
feature/agent-workspace-live-transcript
fix/transcript-consumer-idempotency
chore/ci-event-schema-validation
docs/agents-engineering-rules
```

### Commit Message Style

```text
session-service: add idempotent session creation
jitsi-control: generate role-scoped join tokens
ai-orchestrator: validate summary output schema
frontend: add live transcript reconnect state
```

### Anti-Patterns

- `final changes`
- `stuff`
- `ai updates`
- Large commits touching backend, frontend, infra, docs, and migrations without a clear reason.
- Committing `.env`, local recordings, generated transcripts with PII, or provider credentials.

### Checklist

- [ ] Is the branch focused?
- [ ] Are commits understandable?
- [ ] Are generated files intentional?
- [ ] Are secrets and PII excluded?
- [ ] Does the PR description include tests and risks?

## Pull Request Checklist

Every PR must answer the following before review.

### Architecture

- [ ] The change maps to a service or frontend responsibility defined in this file.
- [ ] No new service, datastore, provider, or architecture pattern was introduced without a decision record.
- [ ] Tenant isolation is preserved.
- [ ] Sync vs async boundaries are justified.
- [ ] Jitsi, AI, and integration responsibilities remain behind adapters.

### API and Events

- [ ] API contract updated where request/response behavior changed.
- [ ] Event schema updated where published/consumed payloads changed.
- [ ] Backward compatibility considered.
- [ ] Idempotency implemented where repeated requests/events are possible.

### Data

- [ ] Database migrations are included and safe.
- [ ] Indexes support new query paths.
- [ ] PII, retention, and audit requirements are considered.
- [ ] Object storage and vector metadata remain tenant-scoped.

### Security

- [ ] Authn/authz covered.
- [ ] Secrets are not committed.
- [ ] Sensitive logs are scrubbed.
- [ ] Consent/audit impacts reviewed.
- [ ] Uploads and external callbacks are validated where applicable.

### AI

- [ ] Prompt changes are versioned.
- [ ] Outputs are schema-validated.
- [ ] RAG retrieval is tenant-scoped.
- [ ] Citations or evidence are included where knowledge base is used.
- [ ] Human override/escalation behavior is preserved.

### Testing

- [ ] Unit tests added or updated.
- [ ] Integration tests added or updated where adapters, DB, Kafka, Redis, or external contracts changed.
- [ ] Contract tests added or updated.
- [ ] Frontend workflow states tested.
- [ ] AI fixtures updated without requiring live provider calls in normal CI.

### Operations

- [ ] Metrics, logs, and traces updated.
- [ ] Runbook updated for operationally significant changes.
- [ ] CI/CD and infrastructure changes validated.
- [ ] Rollback behavior considered.

## Documentation Requirements

### Rules

- Architecture decisions must be documented under `docs/decisions`.
- API contracts must be documented under `docs/api`.
- Event schemas must be documented under `docs/events`.
- Operational procedures must be documented under `docs/runbooks`.
- Service READMEs must include responsibility, owned data, APIs, events, dependencies, local run steps, and test commands.
- AI prompts and output schemas must be documented with version metadata.
- Blog/build-in-public content may exist under `docs/blog` if added, but must not replace engineering docs.

### Service README Template

```markdown
# session-service

## Responsibility

Owns customer engagement session lifecycle and room mapping.

## Owned Tables

- engagement_sessions
- jitsi room mapping table if owned here, otherwise reference Jitsi Control Service

## APIs

- POST /sessions
- GET /sessions/{id}
- POST /sessions/{id}/join

## Events Published

- engagement.session.created
- engagement.session.completed

## Events Consumed

- jitsi.room.created
- routing.agent.assigned

## Dependencies

- PostgreSQL
- Kafka
- Redis
- Jitsi Control Service

## Local Development

Document commands here.

## Tests

Document test commands here.
```

### Decision Record Template

```markdown
# ADR-0001 - Use Jitsi Control Service for Room Credentials

## Status

Accepted

## Context

Customer and agent clients need secure Jitsi join information.

## Decision

Centralize room creation, JWT signing, Jitsi events, and recording control in Jitsi Control Service.

## Consequences

- Frontend cannot create room names or JWTs.
- Session Service coordinates with Jitsi Control Service.
- Recording actions are auditable.
```

### Anti-Patterns

- Architecture details only in chat history.
- API behavior only discoverable from controller code.
- Event payloads only discoverable from Java classes.
- Runbooks that omit failure symptoms, dashboards, and rollback steps.
- Prompt changes without version notes or validation schema updates.

### Checklist

- [ ] Does the change update the relevant engineering docs?
- [ ] Are examples included where future AI agents need precision?
- [ ] Are docs stored in the correct folder?
- [ ] Are decisions recorded when architecture changes?
- [ ] Are runbooks updated for operational changes?

## Forbidden Patterns

These patterns are not allowed without explicit architecture review and a documented decision record.

### Platform

- Building a generic meeting app instead of a customer engagement platform.
- Using public `meet.jit.si` for production.
- Creating unapproved datastores, queues, or AI providers.
- Adding microservices without a clear owned responsibility.
- Cross-service database writes.
- Shared database tables mutated by multiple services.

### Tenancy and Security

- Any tenant-scoped data model without `tenant_id`.
- Redis, Kafka, object storage, or vector data without tenant scoping.
- Predictable Jitsi room names.
- Long-lived Jitsi JWTs or recording URLs.
- Raw secrets, tokens, transcripts, prompts, or customer PII in logs.
- Public AI prompt endpoints.

### AI

- Unvalidated LLM output persisted as business truth.
- RAG retrieval without tenant filtering.
- AI summaries without prompt version and model metadata.
- AI actions without audit or event trail.
- Chain-of-thought storage or display.
- Live provider calls required for normal CI.

### Backend

- Fat controllers.
- Transactional work spanning unrelated services.
- Kafka consumers without idempotency.
- JPA entities returned as REST DTOs.
- Generic `Utils` or `Manager` classes that hide domain concepts.

### Frontend

- Frontend-created Jitsi credentials.
- Untyped API payloads for core workflows.
- Transcript data persisted in localStorage.
- AI suggestions visually indistinguishable from agent-authored content.
- Browser console logging of transcript, prompt, token, or PII data.

### Infrastructure

- Mutable production image tags.
- Manual production database migrations.
- Public databases, Redis, Kafka, or Jitsi admin components.
- Recordings stored on pod-local disks.
- Secrets committed into Git, Docker images, or frontend bundles.

## Definition of Done

A change is done only when it is production-ready for an enterprise SaaS environment and consistent with this architecture.

### Product and Architecture

- [ ] The change supports the customer engagement platform vision.
- [ ] The implementation maps to the defined service responsibilities.
- [ ] No architectural drift was introduced.
- [ ] Human handoff, transcript, summary, ticketing, analytics, or compliance impacts are handled where relevant.

### Code Quality

- [ ] Code follows clean architecture boundaries.
- [ ] Names reflect domain language.
- [ ] Business rules are tested.
- [ ] Infrastructure concerns are isolated behind adapters.
- [ ] No generic helper abstractions were added without clear need.

### Tenancy and Security

- [ ] Tenant isolation is enforced in APIs, persistence, cache, events, storage, and retrieval.
- [ ] Authn/authz are implemented and tested.
- [ ] Sensitive data is protected from logs, metrics, browser storage, and unauthorized APIs.
- [ ] Consent, retention, and audit requirements are satisfied where applicable.

### Data and Events

- [ ] Database migrations are safe and reviewed.
- [ ] Events are documented, versioned, and published after durable state changes.
- [ ] Consumers are idempotent and observable.
- [ ] Object storage and vector metadata are tenant-scoped.

### AI

- [ ] Prompts are versioned.
- [ ] AI outputs are schema-validated.
- [ ] RAG uses tenant-filtered retrieval and citations.
- [ ] AI suggestions are transparent and overridable.
- [ ] AI cost, latency, failure, and validation metrics are emitted.

### Frontend

- [ ] Workflows handle loading, empty, error, reconnect, and permission states.
- [ ] Jitsi integration is isolated behind an adapter.
- [ ] AI suggestions, transcript, and human-authored notes are visually distinct.
- [ ] Core workflows have tests.

### Operations

- [ ] Logs, metrics, traces, dashboards, and alerts are updated.
- [ ] CI passes.
- [ ] Containers build successfully.
- [ ] Deployment and rollback impacts are understood.
- [ ] Documentation and runbooks are updated.

## AI Coding Agent Instructions

### Before Coding

- Read this file first.
- Identify the relevant service or frontend app.
- Search existing code before adding new patterns.
- Confirm the source architecture supports the requested feature.
- If a request conflicts with this file, call out the conflict before implementing.

### While Coding

- Keep changes scoped.
- Prefer existing conventions over new abstractions.
- Write tests with the implementation.
- Update docs when contracts, events, data models, prompts, or operations change.
- Avoid speculative code for future features unless the user explicitly asks for scaffolding.

### Handoff

Every AI agent handoff must include:

- Files changed
- Behavior added or changed
- Tests run
- Tests not run and why
- Migration or operational impact
- Security, tenancy, and AI risks considered

### Hallucination Guardrails

- Do not invent services outside the canonical list unless an architecture decision record is requested.
- Do not invent APIs outside the initial surface without documenting why they belong.
- Do not invent tables outside the suggested model without owning service and migration rationale.
- Do not invent AI flows that bypass STT, LLM Orchestrator, RAG, TTS, or human handoff boundaries.
- Do not invent Jitsi behavior. Use Jitsi Meet IFrame API for embedded UI, Jitsi Videobridge for media, Jicofo for focus/control, Prosody for signaling/auth, Jibri for recording/streaming, and Jigasi or a custom bot for SIP/transcription/audio bridge.
