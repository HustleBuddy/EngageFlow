# Skill: kafka-consumer

Use this skill when implementing Kafka producers or consumers for EngageFlow lifecycle events.

## Purpose

Ensure events are factual, tenant-scoped, versioned, observable, and idempotently consumed.

## Testing Guidance

Use Testcontainers Kafka for integration tests. Cover duplicate delivery, retry, dead-letter, and schema compatibility.

## Observability Guidance

Track consumer lag, processing duration, retry count, dead-letter count, and event type.

## Security Guidance

Events must include tenant id and must not include secrets, access tokens, raw prompts, or unnecessary PII.

