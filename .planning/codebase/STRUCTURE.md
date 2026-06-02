# Repository Structure

**Analysis Date:** 2026-06-02

## Directory Tree

The EngageFlow repository is arranged as a monorepo containing the Spring Boot backend microservices, a web frontend monorepo utilizing NPM workspaces, local infra setups, and system-level design specs.

```text
.
|-- .agent/                           # GSD workflow scripts, templates, and mappings
|-- .agents/                          # Core repo-native instruction contracts (AGENTS.md)
|-- docs/                             # Rich system architecture, APIs, and guidelines
|   |-- architecture/                 # High-level architecture and AI engineering contracts
|   |-- standards/                    # Backend and Frontend coding standard rules
|   `-- use-cases/                    # Primary product workflow requirements
|-- infra/                            # Production and local infra deployments
|   |-- docker/                       # Deployable dockerfile dependencies
|   |-- helm/                         # Kubernetes Helm charts
|   |-- kubernetes/                   # Service deployments and config manifests
|   `-- local/                        # Local database/broker seeding parameters
|-- services/                         # Java Spring Boot Hexagonal microservices
|   |-- pom.xml                       # Aggregated Maven service-parent pom
|   |-- api-gateway/                  # Spring Cloud API Gateway (Terminates public traffic)
|   |-- auth-service/                 # Identity, user RBAC, and credentials service
|   |-- session-service/              # Session state orchestrator and Jitsi room map
|   `-- shared/                       # Internal common backend library dependencies
|       |-- pom.xml                   # Maven parent pom for shared packages
|       |-- shared-events/            # Event contracts (Kafka envelopes)
|       |-- shared-kernel/            # Tenant context, tenant ids, and domain exceptions
|       |-- shared-observability/     # OpenTelemetry filters and correlation headers
|       `-- shared-security/          # Token authentication providers (JWT)
|-- web/                              # Frontend React monorepo root
|   |-- package.json                  # NPM workspaces definition and build pipelines
|   |-- apps/                         # Standalone compiled web portals
|   |   |-- agent-dashboard/          # Live agent queue, chat, and AI copilot dashboard
|   |   `-- customer-widget/          # Customer chat intake and WebRTC media entry widget
|   `-- packages/                     # Internal NPM shared packages
|       |-- api-client/               # Type-safe generated backend endpoints
|       |-- auth/                     # Frontend authentication providers and guards
|       |-- design-system/            # Tailwind theme, layout primitives, and typography
|       |-- jitsi-adapter/            # Opaque Jitsi External SDK WebRTC wrapper
|       |-- realtime-client/          # Reconnecting WebSocket/SSE streaming controllers
|       `-- telemetry/                # Front-end structured logger and metrics aggregator
|-- docker-compose.yml                # Master local compose file (Postgres, Kafka, MinIO, Redis)
|-- Makefile                          # Unified build, test, and dev command runner
|-- pom.xml                           # Root Maven project descriptor and aggregation pom
`-- README.md                         # Project onboarding overview
```

---

## Critical Files & Core Locations

### Backend Microservices Root: `services/`
Every Spring Boot microservice houses a standard directory layout separating ports, adapters, and configs:
- **Application Boot Entry Point:** `src/main/java/com/cx/{service}/{Service}Application.java`
- **Domain Business Aggregates:** `src/main/java/com/cx/{service}/domain/`
- **Application Ports & Workflows:** `src/main/java/com/cx/{service}/application/`
  - Inbound Usecase boundaries: `application/port/in/`
  - Outbound SPI interfaces: `application/port/out/`
  - Workflow Service processors: `application/usecase/`
  - Validation commands: `application/command/`
- **Infrastructure Adapters:** `src/main/java/com/cx/{service}/adapter/`
  - Spring REST Web Controllers: `adapter/in/rest/`
  - Kafka Event Receivers: `adapter/in/kafka/`
  - JPA Database Repositories: `adapter/out/persistence/`
  - Redis cache controllers: `adapter/out/cache/`
- **Spring Setup Configurations:** `src/main/java/com/cx/{service}/config/`
- **Application Configuration Properties:** `src/main/resources/application.yml`
- **Flyway Database Migration Scripts:** `src/main/resources/db/migration/`

### Frontend Monorepo Root: `web/`
Deployable web portals (`web/apps/*`) organize layout components, global routes, and business features under a modular layout:
- **Routing & Global Providers:** `src/app/` - Houses routes, theme contexts, global provider layouts, and local Zustand store configurations (`store.ts`).
- **Feature Modules:** `src/features/` - Groups presentational logic into isolated feature spaces (e.g. `features/queue/`, `features/live-call/`, `features/transcript/`, `features/copilot/`).
  - Feature REST interfaces: `src/features/{feature}/api/`
  - Feature visual buttons and panels: `src/features/{feature}/components/`
  - Feature custom UI hooks: `src/features/{feature}/hooks/`
  - Feature Zustand configurations: `src/features/{feature}/state/`
  - Feature entry/exit definitions: `src/features/{feature}/index.ts`
- **Shared Helpers:** `src/shared/` - Application-wide low-risk hooks and utilities.

---

## Coding Conventions Naming Patterns

To maintain codebase readability for both AI agents and engineers, naming rules are deterministically enforced:

### File Names
- **React Components:** PascalCase file naming (`SessionQueue.tsx`, `LoginForm.tsx`).
- **React Hooks:** camelCase names prefixed with `use` (`useLiveTranscript.ts`, `useJitsiMeeting.ts`).
- **General Utilities:** camelCase names (`telemetry.ts`, `auth.ts`).
- **Zustand Global Stores:** file named `.store.ts` or `.ts` (`store.ts`).
- **Java Files:** PascalCase classes matching standard boundaries (`SessionController.java`, `CreateCustomerSessionService.java`).
- **Flyway SQL Scripts:** Version prefixed by uppercase `V` followed by a timestamp and double underscores (`V202605281015__create_engagement_session_tables.sql`).

### Variable, Method, and Route Naming
- **REST Paths:** Plural, lowercase hyphenated pathing representing resources, avoiding verb actions (`/api/v1/sessions/{id}/join`, `/api/v1/kb/documents`).
- **JSON Fields:** camelCase notation across both inputs and response payloads (`sessionId`, `customerDisplayName`, `createdAt`).
- **Kafka Topics:** Namespace dotted lowercase syntax suffixing a version tag (`cx.session.events.v1`).
- **Zustand State Accessors:** camelCase getters and setters (`setAuth`, `addSession`, `updateSessionStatus`).

---

*Structure analysis: 2026-06-02*
*Update when directories are rearranged*
