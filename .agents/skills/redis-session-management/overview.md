# Skill: redis-session-management

Use this skill for Redis-backed presence, routing queues, short-lived memory, idempotency windows, and realtime coordination.

## Purpose

Use Redis for ephemeral state without making it the durable source of truth.

## Testing Guidance

Use Testcontainers Redis. Verify TTL, key naming, tenant isolation, and fallback when Redis is unavailable.

## Observability Guidance

Track latency, hit/miss, key expiry behavior, command errors, and queue depth.

## Security Guidance

Keys must be tenant-scoped and values must avoid tokens, raw PII, and long-lived secrets.

