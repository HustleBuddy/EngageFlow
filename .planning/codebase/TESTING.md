# Testing Conventions

**Analysis Date:** 2026-06-02

## Testing Architecture & Levels

The EngageFlow test suite enforces a rigorous, multi-level verification pipeline to guarantee business rule correctness, strict tenant isolation, API compatibility, and smooth real-time visual flows.

```mermaid
graph TD
    UnitTest[Unit Tests - JUnit 5 / Vitest] -->|Fast Verify| CoreLogic[Domain aggregates, pure functions, state stores]
    IntegrationTest[Integration Tests - Testcontainers] -->|Verify Infra| Datastores[PostgreSQL queries, Redis key TTLs, Kafka DLTs]
    ContractTest[Contract Tests - OpenAPI / JSON Schema] -->|Verify Boundaries| Interfaces[REST controller request shapes, Kafka topic events]
    E2ETest[E2E Tests - Vitest / JSDom / Playwright] -->|Verify UX flows| UserFlow[Customer session start -> Routing -> Jitsi mount -> Live transcripts]
```

---

## Backend Testing Conventions

All Java backend services isolate testing concerns between lightweight unit sweeps and containerized infrastructure integrations:

### 1. Pure Unit Tests
- **Target:** Domain aggregates (`EngagementSession`) and localized application workflows.
- **Rules:** **Never start Spring Boot** context for unit tests. They must execute in milliseconds.
- **Abstractions:** Mock outgoing Application ports using `Mockito`. Avoid mocking domain objects; instantiate them with concrete test data builders.
- **Example:**
  ```java
  @Test
  void shouldRejectJoinWhenSessionBelongsToAnotherTenant() {
      var otherTenantId = TenantId.of(UUID.randomUUID());
      var command = new GenerateJoinInfoCommand(otherTenantId, sessionId, AgentId.of("agent-99"));
  
      assertThatThrownBy(() -> useCase.handle(command))
              .isInstanceOf(ResourceNotFoundException.class);
  }
  ```

### 2. Microservice Integration Tests (IT)
- **Target:** Database access, schema migrations, caching TTLs, and pub/sub message brokers.
- **Frameworks:** JUnit 5, `@SpringBootTest`, and **Testcontainers**.
- **Rules:** Integrate actual database, cache, and broker containers inside JUnit classes to guarantee production parity:
  - **PostgreSQL Containers:** Verify Flyway migration compatibility and validate that composite indices and queries strictly filter by `TenantId`.
  - **Redis Containers:** Verify correct key namespacing, cache eviction parameters, and TTL settings.
  - **Kafka Containers:** Verify producer event formatting, duplicate delivery handlers (idempotent consumers), retry exponential backoffs, and dead-letter queue (DLQ) routing parameters.
- **Example:**
  ```java
  @Testcontainers
  @SpringBootTest
  class TranscriptConsumerIT {
      @Container
      static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");
  
      @Container
      static KafkaContainer kafka = new KafkaContainer(
              DockerImageName.parse("confluentinc/cp-kafka:7.5.0")
      );
  }
  ```

### 3. API Contract Testing
- REST endpoints are validated against their target OpenAPI specs (`docs/api/`).
- Event payloads published to Kafka topics are validated against strict JSON Schema contracts to prevent serialization failures during rolling service upgrades.

---

## Frontend Testing Conventions

The frontend monorepo utilizes Vitest and React Testing Library to test interactive visual elements and reactive WebSocket feeds:

### 1. Visual Component & Hook Tests
- **Target:** User actions, hooks, and responsive layouts.
- **Rules:** Focus on testing visible user behaviors (e.g. clicking buttons, inputting text) rather than internal component states. Mock third-party Jitsi external frame SDK scripts so tests don't make network calls in CI.
- **Verification States:** Every component suite must verify loading state, empty state, localized API error fallbacks, and security permission gates.
- **Example:**
  ```tsx
  it("shows degraded transcript state when realtime websocket disconnects", async () => {
      render(<TranscriptPanel sessionId="session-1" />);
      
      realtimeClient.emitDisconnect();
      
      expect(await screen.findByText(/showing last known transcript/i)).toBeInTheDocument();
  });
  ```

### 2. Global State & Realtime Stream Tests
- State updates inside the global Zustand store (`store.ts`) are tested with isolated mock segments to verify duplicate-entry avoidance and streaming transcript line merges.
- Test suites must verify that all reactive WebSocket feeds validate inbound message schemas before merging them into active state grids.

---

## Unified Test Runners

Test pipelines can be executed locally using the following CLI definitions:

- **Full Project Build & Compilation Verification:**
  ```bash
  # Root Maven test runner (compiles and verifies all Spring microservices)
  mvn clean test
  ```
- **Microservice-specific Test Runner:**
  ```bash
  mvn test -pl services/session-service
  ```
- **Frontend Monorepo Test Execution:**
  ```bash
  # Run all web workspace Vitest suites in headless JSDom environment
  npm run test
  ```
- **Portal-specific Test Watch Runner:**
  ```bash
  npm run test -w agent-dashboard
  ```

---

*Testing conventions analysis: 2026-06-02*
*Update as testing libraries are updated*
