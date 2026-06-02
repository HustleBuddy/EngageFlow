# Phase 3: Event-Driven Kafka & Analytics Foundation - Research

**Research Date:** 2026-06-02

## 1. Spring Kafka Dependency Setup & Configuration

### Maven Dependency
Every microservice publishing or consuming transactional events requires the `spring-kafka` library:
```xml
<dependency>
    <groupId>org.springframework.kafka</groupId>
    <artifactId>spring-kafka</artifactId>
</dependency>
```

### Shared Events Envelope
We will utilize the standardized `EventEnvelope<T>` from our `shared-events` module:
- Header headers (populated by producers):
  - `x-tenant-id`: String/UUID
  - `x-correlation-id`: String/UUID
  - `x-causation-id`: String/UUID
  - `x-schema-version`: integer

---

## 2. Pub/Sub Topic Registrations

We will define three primary pub/sub topics across our microservices:
1. `engageflow.session.lifecycle` (Published by `session-service`):
   - Payloads: `session.created`, `session.started`, `session.completed`.
2. `engageflow.recording.lifecycle` (Published by `recording-service`):
   - Payloads: `recording.started`, `recording.completed`.
3. `engageflow.ai.lifecycle` (Published by `ai-summary-service`):
   - Payloads: `transcript.generated`, `summary.generated`.

---

## 3. Analytics Service Setup (`analytics-service`) [NEW]

The new service acts as a background metrics consumer aggregating real-time facts into queryable views.

### Schema Migration
Table name `analytics_metrics` will hold global aggregated KPIs for local dashboard rendering.

**V202606021203__create_analytics_tables.sql:**
```sql
CREATE TABLE analytics_metrics (
    tenant_id UUID PRIMARY KEY,
    total_sessions BIGINT NOT NULL DEFAULT 0,
    completed_sessions BIGINT NOT NULL DEFAULT 0,
    total_duration BIGINT NOT NULL DEFAULT 0,
    recording_success_count BIGINT NOT NULL DEFAULT 0,
    transcript_coverage_count BIGINT NOT NULL DEFAULT 0,
    summary_generation_count BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL
);
```

### Background Listener
The `@KafkaListener` processes facts atomically and updates the table row for the tenant:
```java
@KafkaListener(topics = {
    "engageflow.session.lifecycle",
    "engageflow.recording.lifecycle",
    "engageflow.ai.lifecycle"
}, groupId = "analytics-group")
public void handleEvent(ConsumerRecord<String, String> record) {
    // Deserialize envelope, parse event types, and execute transactional increment queries
}
```

---

## 4. Frontend Analytics Dashboard UI (React)

The React analytics view will render inside the idle/empty selection state of the `ActiveCallPanel.tsx`:
- **Metrics Cards:** Sleek cards displaying "Total Calls", "Average Duration", "STT Transcript Coverage", and "Recording Success Ratio" with harmonized HSL gradient overlays and animations.
- **Queue Overview:** Renders dynamic waiting lists and sentiment analysis charts.
- **Data Fetch hook:** Periodically queries the `GET /api/v1/analytics/kpis` endpoint to keep visual graphs updated. A robust local fallback simulator ensures interactive layout testing in sandbox offline modes.
