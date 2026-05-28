# Workflow: Implement Feature

## Purpose

Guide AI coding agents through production-grade feature implementation for EngageFlow without drifting from service ownership, tenant isolation, observability, or clean architecture.

## Prerequisites

- Read `.agents/AGENTS.md`.
- Read `docs/architecture/architecture.md`.
- Read relevant standards under `docs/standards/`.
- Identify the owning service or frontend app.
- Confirm the feature maps to EngageFlow scope: sessions, routing, Jitsi, transcript, AI/RAG, tickets, notifications, analytics, compliance, or tenant management.

## Required Architecture Checks

- [ ] Owning service/app is identified.
- [ ] Data ownership is clear.
- [ ] Sync vs async boundary is justified.
- [ ] Tenant isolation is explicit.
- [ ] Jitsi, AI, Kafka, Redis, and database concerns remain behind adapters.
- [ ] No new datastore, service, or provider is introduced without an ADR.

## Required Coding Steps

1. Locate existing patterns for the target service/app.
2. Add or update domain model/state types.
3. Add use case or feature hook/container.
4. Add adapter code for REST, Kafka, Redis, Jitsi, AI, or persistence as needed.
5. Add migrations or API/event contracts when behavior changes.
6. Update typed clients or DTOs.
7. Keep changes scoped to the feature.

## Observability Requirements

- Add structured logs with `tenantId`, `correlationId`, and relevant domain ids.
- Add metrics for success, latency, validation failures, retries, and downstream failures.
- Propagate tracing across REST and Kafka boundaries.
- Do not log transcript text, prompts, tokens, Jitsi JWTs, or PII.

## Security Requirements

- Enforce authn/authz in backend use cases.
- Enforce tenant filters in repositories, Redis keys, Kafka events, object storage, and vector retrieval.
- Validate all external input.
- Add audit events for consent, recording, export, admin, retention, and sensitive AI actions.

## Testing Requirements

- Unit tests for domain/application behavior.
- Integration tests for persistence, Kafka, Redis, and adapters.
- Contract tests for APIs/events.
- Frontend tests for loading, empty, error, permission, reconnect, and degraded states.
- Tenant isolation negative tests.

## Documentation Requirements

- Update architecture docs if boundaries change.
- Update OpenAPI for API changes.
- Update event schema docs for Kafka changes.
- Update runbooks for operationally meaningful behavior.
- Update AI prompt/schema docs for AI behavior changes.

## Rollout Checklist

- [ ] Feature flag or controlled rollout exists when user impact is high.
- [ ] Migrations are backward compatible.
- [ ] Metrics and alerts are deployed before full rollout.
- [ ] Dashboards can confirm adoption and failures.
- [ ] Support/recovery path is documented.

## Rollback Checklist

- [ ] Code rollback is safe with current schema.
- [ ] Event consumers tolerate old and new schema versions.
- [ ] Feature flag can disable the behavior.
- [ ] Reconciliation job exists for partial side effects if needed.

## Definition of Done

- [ ] Code follows service/app boundaries.
- [ ] Tenant isolation is tested.
- [ ] APIs/events/data changes are documented.
- [ ] Observability is complete.
- [ ] Security review concerns are addressed.
- [ ] Tests pass at the right layers.
- [ ] Rollout and rollback paths are understood.

