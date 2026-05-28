# Session Service - CX Platform

The **Session Service** is a core customer engagement microservice responsible for orchestrating engagement session lifecycles, Jitsi Meet conference room allocations, participant tracking, and multi-tenant session states.

---

## Service Responsibilities

- **Customer Engagement Session Lifecycle**: Transitioning sessions through their lifecycle states: `CREATED` $\rightarrow$ `WAITING` $\rightarrow$ `ACTIVE` $\rightarrow$ `ESCALATED` $\rightarrow$ `COMPLETED` / `FAILED`.
- **Jitsi Room Mapping**: Resolving opaque room mappings (e.g. `meet-tenantPrefix-sessionPrefix`) for embedded Jitsi Meet conference frames, preventing PII leaks in URL parameters.
- **Participant Presence Tracking**: Logging joined/left timestamps for all active actors (Customers, Human Agents, AI Agents) in the database for auditing and real-time frontend workspace presence indicators.
- **Idempotency Protection**: Enforcing strong transaction safety on creation calls using Redis-backed idempotency tracking keys.
- **Tenant Isolation**: Strictly partitioning data, queries, and caches using the platform-wide `TenantContext`.

---

## Technical Architecture

The service is engineered using **Hexagonal Architecture (Ports & Adapters)**, enforcing decoupling between core business logic and external infrastructure dependencies:

```text
       ┌────────────────────────────────────────────────────────┐
       │                      Inbound REST                      │
       │               (e.g., SessionController)                │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Invokes)
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                     Inbound Ports                      │
       │  (e.g., CreateCustomerSessionUseCase, JoinSession)     │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Implemented by)
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                   Application Services                 │
       │ (e.g., CreateCustomerSessionService, JoinService)      │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Accesses)
                                   ▼
       ┌───────────────────────────┴────────────────────────────┐
       │                      Domain Model                      │
       │   (e.g., EngagementSession aggregate, Participant)     │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Delegates outbound calls via)
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                     Outbound Ports                     │
       │    (e.g., RepositoryPort, CachePort, IdempotencyPort)  │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Implemented by Adapters)
                                   ▼
       ┌───────────────────────────┴────────────────────────────┐
       │                   Outbound Adapters                    │
       │ (PersistenceAdapter, CacheAdapter, IdempotencyAdapter) │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Interacts with)
        ┌──────────────────────────┴──────────────────────────┐
        ▼                                                     ▼
┌──────────────┐                                      ┌──────────────┐
│  PostgreSQL  │                                      │  Redis Cache │
└──────────────┘                                      └──────────────┘
```

---

## Data Model & Flyway Schema

The service relies on Flyway for database migration tracking. The schema incorporates a strict parent-child relationship to map active participants to active sessions under tenant isolation.

### `engagement_sessions` (Parent Table)
- `id` (UUID, Primary Key)
- `tenant_id` (UUID, Indexed) - Partitions the database for tenant isolation.
- `customer_id` (UUID) - Points to the initiating customer.
- `session_type` (VARCHAR) - `VIDEO`, `AUDIO`, or `CHAT`.
- `room_id` (VARCHAR, Unique) - Internal unique room identifier.
- `status` (VARCHAR) - State machine status (e.g. `CREATED`, `ACTIVE`).
- `channel` (VARCHAR) - Communication channel (e.g., `WEB`, `MOBILE`).
- `jitsi_room_name` (VARCHAR) - Opaque name mapping to Jitsi.
- `created_at`, `updated_at` (TIMESTAMPTZ) - Timestamps.
- `created_by`, `updated_by` (VARCHAR) - Audit actors.
- `correlation_id` (VARCHAR) - Propagation ID for OpenTelemetry traces.
- `version` (BIGINT) - Optimistic locking protection.

### `engagement_session_participants` (Child Table)
- `id` (UUID, Primary Key)
- `session_id` (UUID, Foreign Key) - Links back to parent session with `ON DELETE CASCADE`.
- `tenant_id` (UUID, Indexed) - Multi-tenant partitioning.
- `participant_id` (UUID) - User/Agent identifier.
- `role` (VARCHAR) - `CUSTOMER`, `AGENT`, or `AI`.
- `joined_at` (TIMESTAMPTZ) - Presence start.
- `left_at` (TIMESTAMPTZ, Nullable) - Presence end.

---

## Redis Caching and Idempotency Design

We leverage a high-performance **Redis** layer for caching active aggregates and enforcing idempotency windows.

### 1. Active Session Cache (Read-Aside & Write-Through)
Active engagement sessions are serialized as JSON and cached in Redis.
- **Key Convention**: `tenant:{tenantId}:session:{sessionId}`
- **TTL**: 30 minutes
- **Flow**:
  - `GET` requests check Redis first. If missed, they load from PostgreSQL and backfill the cache.
  - Mutations (`join`) write to the database and write-through to the Redis cache immediately to ensure strict state consistency.

### 2. Idempotency Cache
Protects session creation mutations against network retries or concurrent race conditions.
- **Key Convention**: `tenant:{tenantId}:idempotency:create-session:{idempotencyKey}`
- **TTL**: 24 hours (86400 seconds)
- **Flow**:
  - On receiving `POST /sessions`, the idempotency cache checks for the key.
  - If found, it fetches the associated `sessionId` from Redis, pulls the active session details (via cache or database), and returns it immediately.
  - If missed, it locks, creates the session, and registers the association.

---

## API Specifications

All routes are prefix-mapped to `/api/v1/sessions` and require an `X-Tenant-Id` header to authorize the request context.

### 1. Create Session
Initializes an engagement session, allocates a Jitsi room mapping, and handles transaction safety via idempotency header.
- **HTTP Method**: `POST /api/v1/sessions`
- **Headers**:
  - `X-Tenant-Id`: `<tenant-uuid>`
  - `Idempotency-Key`: `<request-uuid>`
- **Request Payload**:
  ```json
  {
    "customerId": "85ea7a45-6d13-41c6-9d55-7554f4f0f99d",
    "sessionType": "VIDEO",
    "channel": "WEB"
  }
  ```
- **Response Status**: `201 Created`

### 2. Get Session Details
Retrieves detailed session state, including audit logs, telemetry IDs, and lists of currently tracked participants.
- **HTTP Method**: `GET /api/v1/sessions/{id}`
- **Headers**:
  - `X-Tenant-Id`: `<tenant-uuid>`
- **Response Status**: `200 OK`

### 3. Join Session
Registers a participant presence record and triggers automatic domain state transitions.
- **HTTP Method**: `POST /api/v1/sessions/{id}/join`
- **Headers**:
  - `X-Tenant-Id`: `<tenant-uuid>`
- **Request Payload**:
  ```json
  {
    "participantId": "dd1b4020-1c84-4d89-b88c-8835a43e1191",
    "role": "AGENT"
  }
  ```
- **Response Status**: `200 OK`
- **Inherent Domain Side-Effects**:
  - Customer joining a `CREATED` session transitions it to `WAITING`.
  - Agent or AI joining a `WAITING` or `CREATED` session transitions it to `ACTIVE`.

---

## Local Development & Compilation

### Requirements
- **Java**: 21
- **Maven**: 3.9+
- **Docker**: For running Postgres/Redis dependencies (refer to root `docker-compose.yml`)

### Compilation and Testing
Run the maven clean build from the monorepo root directory. The `-am` (also make) flag will automatically resolve and compile other shared platform libraries (`shared-kernel`, `shared-observability` etc.) in the correct dependency tree order:

```bash
mvn clean test -pl services/session-service -am
```

### Running Locally
To spin up the service standalone on port `8082`:
```bash
mvn -pl services/session-service spring-boot:run
```

---

## Future Scalability Considerations

- **Outbox Pattern for Domain Events**: When session statuses transition, we should persist a `SessionEvent` inside a transactional database outbox table. An async relay can poll this outbox and publish to **Kafka** topics (e.g. `engagement.session.created`, `engagement.session.active`) to ensure atomic mutations and high-fidelity event-driven architecture.
- **WebSocket Presence Synchronization**: Rather than human agents polling the detail endpoint to see if a customer is still in the room, the `join` and `leave` endpoints should broadcast state updates to active Agent Workspaces via a Redis pub/sub channel backed by WebSockets.
- **Vector DB Search Metadata**: Completed transcripts or sessions stored in object storage can be indexed into the knowledge-base vector database, filtered strictly by `tenant_id` to guarantee tenant isolation during LLM retrieval search runs.
