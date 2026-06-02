# Conceptual Architecture

**Analysis Date:** 2026-06-02

## Pattern Overview

EngageFlow is an enterprise-grade multi-tenant SaaS platform built with a distributed microservices backend and modular React web applications.

### Key Characteristics:
- **Clean Hexagonal Architecture (Ports and Adapters)** - Utilized across all backend Java microservices to keep the domain rules decoupled from databases, brokers, and framework APIs.
- **Domain-Driven Design (DDD-lite)** - Business invariants are strictly governed by rich domain entities.
- **Asynchronous Event-Driven Core** - Uses Apache Kafka as a persistent outbox messaging backbone for transactional events, analytics aggregation, and background pipeline executions.
- **Feature-Oriented Frontend Monorepo** - Modular React features packaged logically, separating client UI state from server-derived query caches.
- **Strict Multi-Tenant Isolation** - Authn/authz checks at the API Gateway isolate data query scopes, keys, vector searches, and logging tags using tenant-scoped structures.

---

## Backend Layer Responsibilities

Each backend service (e.g., `session-service`, `auth-service`) is organized into the following strict package layers:

```mermaid
graph TD
    AdapterIn[Adapter In REST / Kafka / Webhook] -->|Uses| InPort[Inbound Ports Use Cases]
    InPort -->|Implemented by| AppService[Application Service Usecase]
    AppService -->|Orchestrates| DomainAggregate[Domain Aggregates & Entities]
    AppService -->|Calls| OutPort[Outbound Ports Repository / Cache / Gateway]
    AdapterOut[Adapter Out Persistence / Kafka / Redis] -.->|Implements| OutPort
    Config[Config Spring Injection / Filters] -.->|Wires| AdapterIn
    Config -.->|Wires| AppService
    Config -.->|Wires| AdapterOut
```

### 1. Domain Layer (`com.cx.{service}.domain`)
- **Purpose:** Model core business concepts and govern logical invariants.
- **Contents:** Rich entities (`EngagementSession`), identifiers (`SessionId`), value objects, and lifecycle enums (`EngagementSessionStatus`).
- **Dependencies:** Strictly isolated. **No dependencies** on Spring, JPA annotations, Hibernate, or any external framework.

### 2. Application Layer (`com.cx.{service}.application`)
- **Purpose:** Direct application workflows, boundary transactions, and authorization guardrails.
- **Sub-packages:**
  - `port.in`: Inbound interfaces representing operations that can be performed (`CreateCustomerSessionUseCase`).
  - `port.out`: Outbound SPI interfaces describing infrastructure requirements (`EngagementSessionRepositoryPort`).
  - `command` / `query`: Self-validating data input objects (`CreateCustomerSessionCommand`).
  - `usecase`: Concrete implementations of inbound ports orchestrating domain behavior (`CreateCustomerSessionService`).
- **Dependencies:** Depends only on the internal Domain layer. Isolated from concrete database tables or messaging clients.

### 3. Adapter Layer (`com.cx.{service}.adapter`)
- **Purpose:** Translate external inputs to application commands and implements SPI requirements for outbound operations.
- **Sub-packages:**
  - `in.rest`: Thin web controllers handling HTTP requests and model mapping (`SessionController`).
  - `in.kafka`: Consumers translating Kafka payloads to command parameters.
  - `out.persistence`: Database mapping entities (`EngagementSessionEntity`), Spring Data JPA interfaces (`JpaEngagementSessionRepository`), and persistence adapter implementations.
  - `out.cache` / `out.jitsi`: Client integrations with Redis, external services, or JWT generators.
- **Dependencies:** Implements/calls Application ports. Fully coupled to framework dependencies (JPA, Redis, Spring).

### 4. Configuration Layer (`com.cx.{service}.config`)
- **Purpose:** Wire components together, register custom filters, and enable framework beans.
- **Contents:** Bean factories, JWT parsing filters, security middleware configurations.

---

## Frontend Monorepo Layer Responsibilities

The React monorepo (`web/`) separates code into self-contained deployable portals (`apps/*`) and shared internal packages (`packages/*`).

### 1. Deployable Applications (`web/apps/*`)
- **`customer-widget`** - Light, mobile-first widget for customer entry, consent capture, and calls.
- **`agent-dashboard`** - High-density desktop workspace for support/sales queues, live call workspaces, transcribing streams, and copilot card suggestions.
- **`admin-portal`** - Administrative panel for RBAC rules, tenant branding, knowledge document ingestion, and compliance settings.

### 2. Shared Packages (`web/packages/*`)
- **`design-system`** - Theme values, typography, animations, and reusable UI components.
- **`jitsi-adapter`** - IFrame constructor encapsulating raw WebRTC scripts behind normalized event hooks.
- **`api-client`** - Typed generated client wrappers handling REST paths and correlation headers.
- **`realtime-client`** - WebSocket/SSE client handling reconnects and subscription channels.
- **`auth`** - Security contexts and OIDC/OAuth2 workforce adapters.

### 3. Feature Directory Structure (`src/features/{feature-name}`)
To keep components focused and maintain boundaries, code is grouped by feature under `features/`:
- `api/` - Query wrappers and API hooks.
- `components/` - Presentational and container React components.
- `hooks/` - Feature-specific hooks.
- `state/` - Local state selectors and Zustand slices.
- `types/` - Type schemas.
- `index.ts` - Public entry gate. Features must **never** import from another feature's internal folders; imports must go through the feature's `index.ts` public exports.

---

## End-to-End Execution Flow

A typical customer video call traverses the following synchronous and asynchronous system boundaries:

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    actor Agent
    participant Gateway as API Gateway
    participant Session as Session Service
    participant Routing as Routing Service
    participant Jitsi as Jitsi Control Service
    participant STT as Streaming STT Engine
    participant AI as AI Orchestrator

    Customer->>Gateway: 1. POST /sessions (Widget intake)
    Gateway->>Session: CreateCustomerSessionCommand
    Session-->>Customer: 2. 201 Created (Return session UUID)
    Session->>Routing: Request routing evaluation
    Routing-->>Session: Mode = WAITING_FOR_AGENT
    Session->>Gateway: Publish session.created to Kafka

    Customer->>Gateway: 3. POST /sessions/{id}/join
    Gateway->>Session: JoinRequest
    Session->>Jitsi: Generate join authorization
    Jitsi-->>Customer: 4. Opaque roomName + signed JWT
    Customer->>Customer: Render embedded Jitsi media frame
    
    Routing->>Agent: 5. Live socket notification (Accept call)
    Agent->>Gateway: POST /sessions/{id}/join (Agent joins)
    Gateway->>Jitsi: Generate agent join token
    Jitsi-->>Agent: 6. Opaque roomName + signed JWT (Agent joins room)

    Customer->>STT: 7. Streams vocal audio
    STT->>Gateway: Push finalized transcript text segment
    Gateway->>Session: Ingest text segment
    Session->>Gateway: Broadcast live transcript via WebSocket
    Gateway->>Agent: 8. Render live text in TranscriptPanel

    AI->>AI: 9. Fetch relevant RAG chunks
    AI->>Agent: 10. Push editable SuggestionCard
```

---

## State Management Architecture (Frontend)

To keep application performance fluid, frontend applications maintain a strict state separation boundary:

### 1. Server-Derived State (TanStack Query)
- **Role:** Caching and refreshing backend database entities.
- **Used For:** Active session detail queries, agent queue lists, and user configurations.
- **Invariants:** Invalided and refetched after command operations (mutations).

### 2. Ephemeral Client UI State (Zustand & React `useState`)
- **Role:** Pure client UI tracking.
- **Used For:** Column layouts, active filter tabs, unsaved text drafts, and dismissed card lists.
- **Constraint:** Sensitive transcripts, access tokens, or tenant keys are **never** persisted in browser `localStorage`.

---

## Platform Error & Logging Conventions

### Backend Error Envelope
All API controllers catch downstream exceptions using `GlobalExceptionHandler` and format response schemas into the standard platform envelope:
- Standard fields: `error.code`, `error.message`, `error.correlationId`, and contextual `details`.
- Exceptions inherit from `BusinessException` in `shared-kernel` (`ConflictException`, `ResourceNotFoundException`, `UnauthorizedException`).

### Tracing and Observability
- **Correlation Propagation:** Gateway filters (`CorrelationIdFilter`) intercept incoming requests and inject `X-Correlation-Id` and `X-Tenant-Id` header tags.
- **Log Formatting:** Production environments format all logs into structured JSON containing context keys (`tenantId`, `correlationId`, `sessionId`, `service`).
- **Telemetry:** Inbound/outbound REST, JDBC SQL execution, and Kafka pub/sub events automatically produce OpenTelemetry tracer spans sent to Grafana Tempo.

---

*Architecture analysis: 2026-06-02*
*Update when major patterns change*
