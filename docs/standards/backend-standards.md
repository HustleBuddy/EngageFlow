# Backend Standards

Context: EngageFlow, a multi-tenant AI-powered customer engagement SaaS using Java 21, Spring Boot 3, PostgreSQL, Redis, Kafka, Docker, Kubernetes, Jitsi, AI orchestration, RAG, STT, and TTS.

These standards apply to backend services including Session Service, Routing Service, Jitsi Control Service, Transcript Service, AI Orchestrator, Knowledge Service, Ticket Service, Notification Service, Analytics Service, Compliance Service, and tenant-facing platform APIs.

## Goals

- Keep service boundaries clear enough for AI coding agents and humans to extend safely.
- Protect tenant isolation across API, persistence, cache, Kafka, object storage, vector retrieval, logs, and traces.
- Prefer clean, testable service code over framework-heavy abstractions.
- Support enterprise SaaS reliability: idempotency, retries, observability, migrations, and secure defaults.
- Keep Jitsi, AI provider, STT/TTS, Redis, Kafka, and database details behind adapters.

## Architecture

### Hexagonal Architecture

Each Spring Boot service must follow a hexagonal structure with domain and application code independent of frameworks.

```text
backend/services/session-service/src/main/java/com/cx/session/
|-- domain/
|   |-- EngagementSession.java
|   |-- EngagementSessionStatus.java
|   |-- SessionId.java
|   `-- SessionDomainEvent.java
|-- application/
|   |-- port/
|   |   |-- in/
|   |   `-- out/
|   |-- command/
|   |-- query/
|   `-- usecase/
|-- adapter/
|   |-- in/
|   |   |-- rest/
|   |   |-- kafka/
|   |   `-- webhook/
|   `-- out/
|       |-- persistence/
|       |-- redis/
|       |-- kafka/
|       |-- jitsi/
|       `-- storage/
|-- config/
`-- SessionServiceApplication.java
```

#### Rules

- `domain` must not depend on Spring, JPA, Kafka, Redis, HTTP clients, or provider SDKs.
- `application` may depend on domain and port interfaces. It must not depend on concrete adapters.
- `adapter.in` translates external input into commands, queries, or events.
- `adapter.out` translates application ports into infrastructure calls.
- `config` wires dependencies and framework concerns only.
- Controllers must be thin. Use cases own workflow orchestration.
- Domain objects enforce invariants. Application services enforce authorization, transaction boundaries, and workflow order.

#### Example

```java
public interface CreateCustomerSessionUseCase {
    CreateCustomerSessionResult handle(CreateCustomerSessionCommand command);
}

public record CreateCustomerSessionCommand(
        TenantId tenantId,
        CustomerRef customerRef,
        EntryPoint entryPoint,
        RoutingMode requestedRoutingMode,
        String idempotencyKey
) {}
```

#### Anti-Patterns

- Injecting `JpaRepository` into controllers.
- Calling an LLM provider from a domain entity.
- Returning JPA entities from REST controllers.
- Putting business rules into MapStruct mappers.
- Creating `CommonService`, `UtilityService`, or `Manager` classes with mixed domain behavior.

### DDD-Lite

Use DDD terminology where it clarifies ownership. Do not create ceremony that slows delivery.

#### Tactical Patterns

- Aggregate: use for lifecycle consistency, such as `EngagementSession`, `AgentAssignment`, `Recording`, `KnowledgeDocument`.
- Value object: use for tenant ids, session ids, room names, language codes, confidence scores, time ranges.
- Domain event: use for facts created by aggregate transitions.
- Repository: use for aggregate persistence behind an application port.
- Domain service: use only for domain logic that does not naturally belong to one aggregate.

#### Rules

- Model lifecycle states explicitly with enums.
- Avoid boolean lifecycle flags like `isActive`, `isDone`, `needsAgent` when a state machine is clearer.
- Use domain language from EngageFlow: engagement session, Jitsi room, transcript segment, AI summary, agent assignment, knowledge document, escalation.
- Keep aggregate transactions small. Do not create multi-service distributed transactions.

#### Example

```java
public enum EngagementSessionStatus {
    CREATED,
    WAITING_FOR_ROUTING,
    AI_ACTIVE,
    WAITING_FOR_AGENT,
    AGENT_ACTIVE,
    WRAP_UP,
    COMPLETED,
    FAILED,
    CANCELLED
}
```

### Modular Boundaries

#### Service Ownership

| Service | Owns |
| --- | --- |
| Session Service | Engagement session lifecycle and room mapping reference |
| Routing Service | Agent availability, queues, skill routing, escalation assignment |
| Jitsi Control Service | Room creation, JWT generation, Jitsi events, recording control |
| Transcript Service | Transcript ingestion, segment persistence, transcript finalization |
| AI Orchestrator | Prompt orchestration, LLM calls, tool calls, output validation |
| Knowledge Service | Document ingestion, chunks, embeddings, tenant-scoped retrieval |
| Notification Service | Email, SMS, WhatsApp, in-app notification delivery |
| Analytics Service | KPI aggregation and dashboard read models |
| Compliance Service | Consent, retention, audit logs, PII controls |

#### Dependency Rules

- A service owns its database writes.
- Cross-service communication must use REST, Kafka events, or explicitly approved read models.
- Shared libraries must contain platform utilities only: security context, observability helpers, event envelope types, test fixtures.
- Do not share domain models across services.
- Do not create cyclic service dependencies.

#### Checklist

- [ ] Does this code belong to the service that owns the data it changes?
- [ ] Does the use case have a clear input command/query?
- [ ] Are external systems behind ports?
- [ ] Is tenant context required at the application boundary?
- [ ] Are domain terms used consistently?

## API Design

### REST Naming

#### Rules

- Use plural resource names.
- Use domain actions only where CRUD is insufficient.
- Keep Jitsi implementation details out of public API names unless the resource is explicitly Jitsi-controlled.
- Use `camelCase` JSON fields.
- Use UUIDs for platform ids.

#### EngageFlow API Examples

```http
POST /api/v1/sessions
GET /api/v1/sessions/{sessionId}
POST /api/v1/sessions/{sessionId}/join
POST /api/v1/sessions/{sessionId}/assign-agent
POST /api/v1/sessions/{sessionId}/escalate
POST /api/v1/sessions/{sessionId}/recording/start
POST /api/v1/sessions/{sessionId}/recording/stop
POST /api/v1/transcripts/events
POST /api/v1/ai/suggest
POST /api/v1/ai/summary
POST /api/v1/kb/documents
```

#### Anti-Patterns

- `POST /api/v1/doSessionStuff`
- `POST /api/v1/startJitsiThing`
- `GET /api/v1/getAllData`
- Exposing provider-specific IDs as primary API identifiers.

### Versioning

- Public APIs must include a major version in the path: `/api/v1`.
- Internal service APIs may use path versioning or media-type versioning, but must be documented.
- Breaking changes require a new major version or compatibility adapter.
- Event schemas use schema version fields, not URL versioning.

### Pagination

Use cursor pagination for mutable, high-volume lists such as sessions, transcripts, audit logs, tickets, and recordings.

```http
GET /api/v1/sessions?status=WAITING_FOR_AGENT&limit=50&pageToken=eyJjcmVhdGVkQXQiOiIyMDI2...
```

Response:

```json
{
  "data": [
    {
      "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
      "status": "WAITING_FOR_AGENT",
      "createdAt": "2026-05-28T10:15:30Z"
    }
  ],
  "page": {
    "limit": 50,
    "nextPageToken": "eyJjcmVhdGVkQXQiOiIyMDI2..."
  }
}
```

#### Rules

- Default `limit` must be conservative.
- Maximum `limit` must be enforced.
- Do not use offset pagination for live queues or large mutable datasets.
- Sort order must be deterministic.

### Filtering

#### Rules

- Only expose indexed filters.
- Tenant filters are implicit from authenticated tenant context.
- Validate enum filters strictly.
- Date ranges must have maximum windows for large datasets.

Example:

```http
GET /api/v1/sessions?status=COMPLETED&from=2026-05-01T00:00:00Z&to=2026-05-28T23:59:59Z
```

### Validation

Use Jakarta Bean Validation at the API boundary and domain validation inside use cases.

```java
public record CreateSessionRequest(
        @NotNull EntryPoint entryPoint,
        @Valid CustomerRequest customer,
        @Size(max = 120) String intentHint,
        @Pattern(regexp = "^[a-z]{2}(-[A-Z]{2})?$") String preferredLanguage
) {}
```

#### Rules

- Validate request shape before use case invocation.
- Validate authorization and tenant ownership in the application layer.
- Validate domain state transitions in domain/application code.
- Reject unknown enum values. Do not silently default.

### OpenAPI

#### Rules

- Every public API must be described in OpenAPI.
- OpenAPI examples must include tenant-aware scenarios and error responses.
- Generated clients must be stable and versioned.
- Contract tests must fail if implementation diverges from OpenAPI.

### Error Handling

Use a consistent error envelope.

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

#### Status Code Standards

| Status | Use |
| --- | --- |
| `400` | Malformed request or validation failure |
| `401` | Missing or invalid authentication |
| `403` | Authenticated but not authorized |
| `404` | Resource absent or hidden by tenant isolation |
| `409` | State conflict or idempotency conflict |
| `422` | Semantically valid request rejected by domain rules |
| `429` | Rate limit exceeded |
| `500` | Unexpected server failure |
| `503` | Dependency unavailable |

### Response Format

#### Rules

- Single-resource responses return an object.
- List responses return `{ "data": [], "page": {} }`.
- Command responses return the new state or accepted job state.
- Do not return raw provider payloads.

### Idempotency

Required for:

- `POST /sessions`
- `POST /sessions/{sessionId}/join` if room creation may occur
- `POST /sessions/{sessionId}/recording/start`
- `POST /sessions/{sessionId}/recording/stop`
- `POST /tickets`
- notification sends
- external CRM/ticketing sync

Request:

```http
POST /api/v1/sessions
Idempotency-Key: customer-widget-01HX9E4Q...
```

Implementation rule:

```sql
CREATE UNIQUE INDEX ux_idempotency_tenant_operation_key
    ON idempotency_records (tenant_id, operation, idempotency_key);
```

## Database

### Entity Design

#### Rules

- Use UUID primary keys for platform entities.
- Every tenant-scoped table must include `tenant_id`.
- Use explicit lifecycle status columns.
- Use `created_at`, `updated_at`, and `version` for mutable entities.
- Use `created_by` and `updated_by` when human or service actor attribution matters.
- Do not expose entity classes as REST DTOs.
- Keep JPA entity constructors protected and use factories where helpful.

Example:

```java
@Entity
@Table(name = "engagement_sessions")
class EngagementSessionEntity {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EngagementSessionStatus status;

    @Version
    private long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
```

### Migrations

Use Flyway or Liquibase. Pick one per repository and stay consistent.

#### Rules

- Every schema change must be migration-managed.
- Migration filenames must include timestamp and domain intent.
- Migrations must be backward-compatible for rolling deploys where possible.
- Destructive changes require two-phase migration and data validation.

Example:

```text
V202605281015__create_engagement_session_tables.sql
V202605281130__add_transcript_segment_confidence.sql
```

### Indexing

#### Rules

- Index all tenant-scoped primary query paths.
- Use composite indexes beginning with `tenant_id` for tenant-bound queries.
- Add indexes with observed query paths, not speculative fields.
- Review indexes for write amplification on high-volume transcript tables.

Example:

```sql
CREATE INDEX idx_transcripts_tenant_session_start
    ON transcripts (tenant_id, session_id, start_ms);
```

### Audit Fields

Use audit fields where changes matter for compliance and supportability.

```sql
created_at TIMESTAMPTZ NOT NULL,
created_by UUID,
updated_at TIMESTAMPTZ NOT NULL,
updated_by UUID,
deleted_at TIMESTAMPTZ,
deleted_by UUID,
version BIGINT NOT NULL DEFAULT 0
```

### Soft Deletes

#### Rules

- Use soft deletes for users, customers, knowledge documents, and tenant-configurable business records when retention requires recoverability.
- Do not use soft deletes to avoid implementing retention policies.
- Queries must exclude soft-deleted rows by default.
- Deletion must be audited.

### Tenant Isolation

#### Rules

- Repositories must require `TenantId` in tenant-scoped queries.
- Never infer tenant only through join chains.
- Use database constraints and indexes to support tenant isolation.
- Consider row-level security for high-risk shared schemas, but do not rely on it as the only application control.

Bad:

```java
Optional<EngagementSessionEntity> findById(UUID id);
```

Good:

```java
Optional<EngagementSessionEntity> findByTenantIdAndId(UUID tenantId, UUID id);
```

## Kafka and Eventing

### Topic Naming

Use domain-oriented topic names.

```text
cx.session.events.v1
cx.routing.events.v1
cx.jitsi.events.v1
cx.transcript.events.v1
cx.ai.events.v1
cx.knowledge.events.v1
cx.ticket.events.v1
cx.notification.events.v1
cx.analytics.events.v1
cx.compliance.events.v1
```

### Event Contracts

All events must use a standard envelope.

```java
public record EventEnvelope<T>(
        UUID eventId,
        String eventType,
        int schemaVersion,
        UUID tenantId,
        Instant occurredAt,
        UUID correlationId,
        UUID causationId,
        String producer,
        T payload
) {}
```

### Schema Versioning

#### Rules

- Events must include `schemaVersion`.
- Additive changes are preferred.
- Breaking changes require a new event type or topic version.
- Consumers must tolerate unknown fields.
- Event contracts must be documented under `docs/events`.

### Retries

#### Rules

- Retry transient failures only.
- Use bounded exponential backoff with jitter.
- Do not retry validation, authorization, tenant isolation, or schema errors.
- Use circuit breakers for downstream calls made by consumers.

### Dead-Letter Queues

Dead-letter records must preserve:

- original topic, partition, offset
- event id
- tenant id
- correlation id
- failure category
- exception class
- sanitized failure message

Topic convention:

```text
cx.transcript.events.v1.dlt
cx.ai.events.v1.dlt
```

### Idempotent Consumers

Consumer example:

```java
@Transactional
public void handle(EventEnvelope<TranscriptFinalizedPayload> event) {
    if (processedEventRepository.exists(event.eventId())) {
        return;
    }

    tenantGuard.requireTenant(event.tenantId());
    summaryUseCase.generateForTranscript(event.tenantId(), event.payload().sessionId());
    processedEventRepository.markProcessed(event.eventId());
}
```

#### Rules

- Idempotency must be persisted for business-critical consumers.
- Kafka offset commits must happen only after successful processing.
- Duplicate delivery is normal. Code for it.
- Consumers must emit metrics for success, retries, failures, and dead-letter writes.

## Security

### JWT

#### Rules

- Validate issuer, audience, expiration, not-before, signature, and key id.
- Use short-lived access tokens.
- Do not trust roles or tenant ids from unsigned or unverified tokens.
- Jitsi JWTs must be generated by Jitsi Control Service only and scoped by room, participant role, tenant, and expiration.

### OAuth2

- Use OAuth2/OIDC for workforce users where possible.
- Use signed entry tokens for public customer widget flows.
- Service-to-service authentication must use workload identity, mTLS, or short-lived service credentials depending on deployment maturity.

### RBAC

Model platform roles explicitly:

```text
CUSTOMER_PARTICIPANT
AGENT
SUPERVISOR
ADMIN
SERVICE
```

#### Rules

- Authorize by tenant, role, resource relationship, and action.
- Supervisors can access team-scoped sessions and analytics.
- Agents can access assigned sessions and queue data allowed by tenant policy.
- Customers can access only their signed session context.

### Tenant Isolation

Security controls must enforce tenant isolation at:

- API Gateway tenant resolution
- service authorization
- repository queries
- Redis keys
- Kafka headers and payload
- object storage paths
- vector DB filters
- logs and traces

### Secure Coding

#### Rules

- Never log tokens, prompts, transcript text, customer PII, Jitsi JWTs, or provider credentials.
- Validate file uploads by size, type, tenant ownership, and malware scan path.
- Use parameterized SQL and JPA criteria; no string-concatenated SQL from request data.
- Apply rate limits to public entry, AI, upload, and notification APIs.
- Use secure defaults for CORS, cookies, headers, and actuator exposure.
- Actuator endpoints must be restricted in production.

## Testing

### Unit Testing

#### Rules

- Domain tests must not start Spring.
- Use cases should test success, validation, authorization rejection, state conflicts, and idempotency.
- Mock ports, not domain objects.

Example:

```java
@Test
void shouldRejectJoinWhenSessionBelongsToAnotherTenant() {
    var command = new GenerateJoinInfoCommand(otherTenantId, sessionId, AgentId.of(...));

    assertThatThrownBy(() -> useCase.handle(command))
            .isInstanceOf(ResourceNotFoundException.class);
}
```

### Integration Testing

Use Testcontainers for PostgreSQL, Redis, and Kafka.

```java
@Testcontainers
@SpringBootTest
class TranscriptConsumerIT {
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @Container
    static KafkaContainer kafka = new KafkaContainer(
            DockerImageName.parse("confluentinc/cp-kafka:7.6.0")
    );
}
```

#### Rules

- Integration tests must verify migrations.
- Repository tests must verify tenant isolation.
- Kafka tests must verify duplicate delivery and dead-letter behavior.
- Redis tests must verify TTL and tenant-scoped keys.

### Contract Testing

- REST APIs must be tested against OpenAPI contracts.
- Kafka event producers and consumers must be tested against event schemas.
- Breaking contract changes require explicit approval and migration plan.

### Performance Testing

Focus performance tests on:

- session creation throughput
- join info latency
- routing queue latency
- transcript segment ingestion throughput
- AI suggestion latency budget
- Kafka consumer lag under burst
- database query performance for tenant-scoped lists

### Test Checklist

- [ ] Domain invariants covered.
- [ ] Tenant isolation covered.
- [ ] REST contracts covered.
- [ ] Event contracts covered.
- [ ] Kafka duplicate delivery covered.
- [ ] Redis TTL and key scoping covered.
- [ ] Migration validation covered.
- [ ] Critical path performance tested.

## Observability

### Structured Logging

Logs must be structured JSON in production.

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

#### Rules

- Include `service`, `tenantId`, `correlationId`, and relevant domain id.
- Do not log PII, raw transcripts, prompts, tokens, or JWTs.
- Use consistent event names.

### Tracing

Use OpenTelemetry-compatible tracing.

#### Required Spans

- HTTP inbound and outbound calls
- Kafka producer and consumer handling
- PostgreSQL calls
- Redis calls
- Jitsi control calls
- object storage calls
- vector DB calls
- LLM/STT/TTS provider calls

### Metrics

Required metric categories:

- API latency, errors, saturation
- Kafka lag, retries, dead-letter writes
- DB query latency and pool usage
- Redis latency and errors
- Jitsi room and recording operations
- transcript ingestion latency
- AI latency, token/cost, validation failures
- RAG retrieval latency and no-citation count

### Correlation IDs

#### Rules

- Generate a correlation id at the gateway if absent.
- Propagate through REST headers, Kafka headers, logs, and traces.
- Use causation id for event chains.

Headers:

```text
X-Correlation-Id
X-Causation-Id
X-Tenant-Id
```

## Docker and Kubernetes

### Docker

#### Rules

- Build minimal runtime images.
- Run as non-root.
- Do not include secrets in images.
- Include health endpoints.
- Pin base image versions.

### Kubernetes

#### Rules

- Each service must define resource requests and limits.
- Configure liveness and readiness probes.
- Configure graceful shutdown for HTTP and Kafka consumers.
- Use ConfigMaps for non-secret config and Secrets or secret manager integration for secrets.
- Use service accounts with least privilege.
- Keep AI workers and transcript consumers independently scalable from APIs.

## Anti-Patterns

### Architecture Anti-Patterns

- Fat controllers containing workflow and domain logic.
- Cross-service database writes.
- Shared domain model libraries across services.
- Provider SDKs inside domain or application layers.
- One service that owns session, routing, Jitsi, transcript, AI, and ticketing.

### API Anti-Patterns

- Unversioned public APIs.
- Returning provider responses directly.
- Using `200 OK` for validation failures.
- Offset pagination for live or high-volume mutable data.
- Missing idempotency on commands that users can retry.

### Database Anti-Patterns

- Tenant-scoped tables without `tenant_id`.
- Repository methods that query by id only.
- JSON blob tables for core lifecycle data.
- Manual production schema edits.
- Soft deletes without query enforcement or retention policy.

### Kafka Anti-Patterns

- Events named as commands.
- Consumers without idempotency.
- Publishing before database commit.
- One generic topic for all events.
- Infinite retries for poison messages.

### Security Anti-Patterns

- Trusting tenant id from request body.
- Logging JWTs, transcripts, prompts, or PII.
- Long-lived signed recording URLs.
- Public actuator endpoints.
- Frontend-generated Jitsi credentials.

### Testing Anti-Patterns

- Only controller tests with mocked repositories.
- Live LLM/STT/TTS calls in normal CI.
- Integration tests without Testcontainers.
- No duplicate-delivery tests for Kafka consumers.
- No tenant-isolation negative tests.

## Code Review Standards

Reviewers must block changes that violate service boundaries, tenant isolation, or security rules.

### Required Review Questions

- [ ] Does the code belong to this service?
- [ ] Is tenant isolation enforced in APIs, queries, cache keys, events, and logs?
- [ ] Are use cases explicit and testable?
- [ ] Are transactions scoped to one consistency boundary?
- [ ] Are API and event contracts updated?
- [ ] Are migrations safe and indexed?
- [ ] Are Kafka consumers idempotent?
- [ ] Are retries bounded and observable?
- [ ] Are errors mapped to stable codes?
- [ ] Are logs scrubbed?
- [ ] Are tests meaningful and layered?

### Merge Requirements

- [ ] Formatting and static analysis pass.
- [ ] Unit tests pass.
- [ ] Integration tests pass for touched adapters.
- [ ] Contract tests pass for touched APIs/events.
- [ ] Migration validation passes.
- [ ] Docker image builds for touched service.
- [ ] Observability changes included for new workflows.

