---
phase: "03"
name: "event-driven-kafka-analytics-foundation"
created: 2026-06-02
---

# Phase 3: Event-Driven Kafka & Analytics Foundation - Context

## Domain Boundary

Phase 3 introduces transactional event-driven decoupling and real-time performance KPI metrics into **EngageFlow**. It integrates standard Spring Kafka configurations and producer components across `session-service`, `recording-service`, and `ai-summary-service` to broadcast facts as they occur. On the background, it establishes a new microservice `analytics-service` that consumes these lifecycle facts atomically to compute tenant-level performance KPIs. In the user workspace, it renders a premium, interactive `AnalyticsDashboard` panel inside the idle call workspace of the `agent-dashboard` React app.

---

## Implementation Decisions

### Spring Kafka Configurations
- Hook standard Spring Kafka producer libraries into each service.
- Standardize events using `EventEnvelope<T>` envelope classes containing multi-tenant header scopes (`x-tenant-id`, `x-correlation-id`, `x-causation-id`, `x-schema-version`).
- Declare and bind topics: `engageflow.session.lifecycle`, `engageflow.recording.lifecycle`, and `engageflow.ai.lifecycle`.

### Analytics Microservice
- Create independent Spring Boot 3 / Java 21 service under `services/analytics-service`.
- Ingest lifecycle facts asynchronously using a background `@KafkaListener` to atomically increment target counters inside table `analytics_metrics` via JPA.
- Expose a simple `GET /api/v1/analytics/kpis` endpoint to retrieve aggregated scores.

### Agent Dashboard Analytics Visuals
- Create a visual `AnalyticsDashboard` React panel inside `ActiveCallPanel.tsx` (renders when no active session is selected).
- Implement HSL gradient styling cards displaying "Total Calls", "Average Duration", "STT Transcript Coverage", and "Recording Success Ratio".
- Bundle an interactive local simulator within the dashboard component to support continuous local testing.

---

## Canonical References

### Core Platform Standards
- `.agents/AGENTS.md` — central engineering rules and tenant isolation guidelines.
- `docs/standards/backend-standards.md` — Java 21, Spring Boot, Hexagonal Architecture, validation and error specifications.
- `docs/standards/frontend-standards.md` — React and design patterns.

### Local Development Setup
- `docker-compose.yml` — postgres, kafka, minio, and tracer port definitions.
