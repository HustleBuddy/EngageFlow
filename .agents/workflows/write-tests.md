# Workflow: Write Tests

## Purpose

Create tests that protect EngageFlow architecture, tenant isolation, service contracts, realtime flows, and AI correctness.

## Prerequisites

- Identify layer under test: domain, application, adapter, contract, frontend, E2E, performance.
- Read backend/frontend standards.
- Gather fixtures without production PII.

## Required Architecture Checks

- [ ] Test targets the owning module.
- [ ] Test validates behavior, not framework internals.
- [ ] Tenant isolation and negative paths are included.
- [ ] Async duplicate delivery is considered where relevant.

## Required Coding Steps

1. Add focused unit tests for domain/application rules.
2. Add integration tests with Testcontainers for PostgreSQL, Redis, and Kafka.
3. Add contract tests for APIs and events.
4. Add frontend component tests for states and permissions.
5. Add E2E coverage for critical workflows only.
6. Add deterministic AI fixtures for prompts and schemas.

## Observability Requirements

- Tests should assert metrics/log behavior for critical failure paths when practical.
- Avoid snapshotting sensitive logs.

## Security Requirements

- Use synthetic tenant/customer data.
- Include cross-tenant access denial tests.
- Avoid live credentials and live AI provider calls in normal CI.

## Testing Requirements

- Tests must be deterministic.
- Avoid sleeps; use polling/time control.
- Use fixtures with clear names.
- Cover success, validation failure, authorization failure, conflict/idempotency, and dependency failure.

## Documentation Requirements

- Document test commands in service/app README.
- Document required test fixtures.

## Rollout Checklist

- [ ] Tests are included in CI.
- [ ] Slow tests are tagged appropriately.
- [ ] Flaky tests are fixed before merge.

## Rollback Checklist

- [ ] Test-only changes can be reverted without production impact.
- [ ] Removed tests are justified by changed behavior.

## Definition of Done

- [ ] Tests fail without the intended behavior and pass with it.
- [ ] Tenant isolation is covered.
- [ ] Contract and async behavior are covered where relevant.

