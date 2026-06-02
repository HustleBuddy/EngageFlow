# Coding Conventions

**Analysis Date:** 2026-06-02

## Core Styling & Language Standards

### Backend (Java)
- **Modern Java 21 Features:** Use records for data transfer commands (`CreateCustomerSessionCommand`), text blocks for multi-line SQL or prompt formats, pattern matching, and enhanced switch expressions.
- **Lombok Usage:** Leverage Lombok annotations (`@Getter`, `@Setter`, `@Builder`, `@NoArgsConstructor`, `@AllArgsConstructor`) on database entities and structural models to eliminate boilerplate, but **never** on core pure Domain models (keep domain models vanilla and highly explicit).
- **MapStruct Conversions:** Utilize compile-time safe MapStruct mappers to translate data structures between persistence entities and pure domain aggregates, keeping mapped functions clean of custom business calculations.

### Frontend (TypeScript / React)
- **Strict TypeScript:** Mandatory type mappings for all variables, parameters, API contracts, and event listeners. No implicit `any` declarations.
- **Tailwind with Design Tokens:** Utilize Tailwind CSS 3.x utility classes configured with strict HSL design tokens (`bg-primary`, `text-primary-foreground`). Avoid hardcoding ad-hoc color hex codes or pixels.
- **Vanilla CSS Preferences:** In accordance with the platform development guidelines, vanilla CSS is preferred for custom layout controls. Avoid adding new heavy utility dependencies unless explicitly requested.

---

## Architecture Conventions & Module Boundaries

### Backend Microservices (Hexagonal Rules)
- **Domain Purity:** The `domain` package must remain fully isolated. It **must not** contain any references to Spring annotations (`@Component`, `@Autowired`), database JPA specifications (`@Entity`, `@Table`), or message brokers. Domain classes must enforce invariants inside their constructors and method blocks.
- **Thin Controllers:** REST controllers under `adapter.in.rest` are exclusively responsible for translating HTTP JSON structures to self-validating application Command records and returning standard HTTP status envelopes. They must **never** access database repositories directly.
- **Explicit Port Boundaries:** Use case services must communicate with external subsystems (Postgres, Redis, Kafka, Jitsi API) through explicit outbound Ports (`SessionCachePort`), which keeps infrastructure implementations behind adapters.

### Frontend Monorepo (Feature Boundaries)
- **Self-Contained Features:** Feature code resides strictly within `web/apps/{app}/src/features/{feature}/`.
- **Public API Exports (`index.ts`):** A feature module must only expose its public interface (components, hooks, state slices) via its root `index.ts`. Direct imports into another feature's internal folders (e.g. `import x from '@/features/live-call/components/Card'`) are strictly blocked.
- **Ephemerality:** Server-derived databases must never be duplicated into local stores. Caches are strictly managed by TanStack Query, leaving Zustand to manage high-speed, volatile UI configurations.

---

## Error Handling Strategies

### Backend Exception Architecture
All backend services capture exceptions and bubble them up to a localized `@RestControllerAdvice` wrapper (`GlobalExceptionHandler.java`), yielding a structured JSON error envelope:

```json
{
  "error": {
    "code": "SESSION_NOT_FOUND",
    "message": "The requested engagement session does not exist or has been archived.",
    "correlationId": "8f28876c-3e11-4fa5-b778-9ee2c85e2b0c",
    "details": {
      "sessionId": "b6a7102e-1234-abcd-9988-123456789012"
    }
  }
}
```

- **Standard Base Class:** Custom service exceptions must inherit from `BusinessException` (defined in `shared-kernel` under `services/shared/shared-kernel/src/main/java/com/cx/shared/kernel/exception/`).
- **Standard Service Mappings:**
  - `ValidationException` -> Maps to `400 Bad Request` (Jakarta bean validations, format parameters).
  - `UnauthorizedException` -> Maps to `401 Unauthorized` (Token signature failures, missing credentials).
  - `ResourceNotFoundException` -> Maps to `404 Not Found` (Missing or hidden tenant-bound entities).
  - `ConflictException` -> Maps to `409 Conflict` (Idempotency token collisions, invalid state machine transitions).

### Frontend Error Boundaries
- **React Error Boundaries:** High-risk routing blocks and container widgets must be wrapped using `<ErrorBoundary>` components from `react-error-boundary`.
- **Safe Fallbacks:** Error fallbacks must show clear, localized recovery actions (e.g. a "Retry Connection" button) instead of dumping console logs or blank white pages.
- **Accessible Warnings:** Do not rely on colored highlights alone to denote error states; provide explicit text and descriptive SVG icons.

---

## Multi-Tenancy & Security Hard Rules

- **Authn Resolution:** The frontend must **never** specify raw `tenantId` parameters inside HTTP request bodies. The `api-gateway` resolves the tenant context from verified JWT claims or signed widget entry tokens, appending the `X-Tenant-Id` header to downstream calls.
- **Database Query Constraints:** Every SQL/JPA fetch query **must** filter by `TenantId`. Generic `findById(UUID id)` lookups are forbidden for tenant-bound data; use `findByTenantIdAndId(UUID tenantId, UUID id)`.
- **Key Namespacing:** Redis key lookups must begin with `tenant:{tenantId}:` namespace prefixes.
- **S3 Folder Scoping:** Audio/video object storage paths must follow a strict tenant folder nesting: `s3://cx-recordings/{environment}/tenant/{tenantId}/session/{sessionId}/recording/{recordingId}.mp4`.
- **Vector Search Filters:** Vector database RAG queries must inject `tenantId` metadata filter parameters directly into similarity algorithms, avoiding post-query application-side filtering.
- **Logging Sanitization:** Never log customer PII, clear-text prompts, raw voice transcripts, Jitsi token strings, or service password parameters. Logs are structured JSON capturing contextual fields (`tenantId`, `correlationId`, `sessionId`, `service`).

---

*Conventions analysis: 2026-06-02*
*Update as architectural guidelines evolve*
