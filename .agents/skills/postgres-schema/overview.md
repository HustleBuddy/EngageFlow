# Skill: postgres-schema

Use this skill when adding or changing PostgreSQL schema, migrations, indexes, or repositories.

## Purpose

Protect tenant isolation, data integrity, query performance, and migration safety.

## Testing Guidance

Run migration validation and repository integration tests with Testcontainers PostgreSQL.

## Observability Guidance

Track query latency, connection pool usage, migration failures, and slow queries.

## Security Guidance

Tenant-scoped tables require `tenant_id` and tenant-bound indexes.

