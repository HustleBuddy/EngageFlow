# Workflow: Add Kafka Event

## Purpose

Add or change Kafka events while preserving compatibility, idempotency, tenant isolation, and operational safety.

## Prerequisites

- Read eventing standards in `docs/standards/backend-standards.md`.
- Identify producer and consumers.
- Confirm the event is a fact, not a command.

## Required Architecture Checks

- [ ] Producer owns the state that creates the fact.
- [ ] Event is published after durable state commit.
- [ ] Outbox pattern or equivalent atomic publish strategy is used.
- [ ] Consumers are idempotent.
- [ ] Schema versioning and compatibility are defined.

## Required Coding Steps

1. Define event payload and envelope.
2. Add schema docs under `docs/events` when event docs exist.
3. Add producer after transaction commit/outbox.
4. Add or update consumer handler.
5. Add processed-event tracking for business-critical consumers.
6. Add retry and dead-letter behavior.
7. Add metrics and logs.

## Observability Requirements

- Metrics: produced, consumed, failed, retried, dead-lettered, lag.
- Logs include `eventId`, `eventType`, `tenantId`, `correlationId`.
- Traces propagate from producer to consumer.

## Security Requirements

- Event includes tenant id.
- Event payload excludes secrets, tokens, raw prompts, and unnecessary PII.
- Consumer validates tenant context before processing.

## Testing Requirements

- Producer schema test.
- Consumer schema test.
- Duplicate delivery test.
- Retry and dead-letter test.
- Tenant isolation test.

## Documentation Requirements

- Document topic name, event type, schema version, producer, consumers, and compatibility rules.

## Rollout Checklist

- [ ] Consumers can ignore unknown fields.
- [ ] New consumers can be deployed before producers if needed.
- [ ] Lag dashboard and DLT alerts exist.

## Rollback Checklist

- [ ] Producers can stop publishing safely.
- [ ] Consumers tolerate missing new event.
- [ ] DLT replay instructions exist.

## Definition of Done

- [ ] Event is factual, versioned, tenant-scoped, observable, and idempotently consumed.

