# Workflow: Review PR

## Purpose

Review pull requests for production readiness, architecture alignment, security, observability, testability, and tenant isolation.

## Prerequisites

- Read changed files and related docs.
- Identify affected services/apps and workflows.
- Review tests and CI results.

## Required Architecture Checks

- [ ] Change maps to EngageFlow architecture.
- [ ] Service boundaries are preserved.
- [ ] Data ownership is not violated.
- [ ] Sync/async boundaries are justified.
- [ ] No fake patterns, speculative services, or unrelated architecture were added.

## Required Coding Steps

1. Review domain/application logic first.
2. Review adapters and integration failure modes.
3. Review API/event contracts and compatibility.
4. Review database migrations and indexes.
5. Review tenant isolation paths.
6. Review observability and operations.
7. Review tests for meaningful behavior.

## Observability Requirements

- Logs are structured and scrubbed.
- Metrics cover success/failure/latency/retries.
- Traces propagate across boundaries.
- Dashboards/alerts are updated for operationally meaningful changes.

## Security Requirements

- Authn/authz enforced server-side.
- Tenant isolation tested.
- No secrets, tokens, prompts, transcripts, or PII in logs/storage where not allowed.
- Uploads, callbacks, and realtime messages are validated.

## Testing Requirements

- Unit tests for domain logic.
- Integration tests for DB/Kafka/Redis/provider adapters.
- Contract tests for API/event changes.
- Frontend tests for critical states.
- Regression tests for bug fixes.

## Documentation Requirements

- Docs updated for APIs, events, schemas, prompts, migrations, or runbooks.
- PR description includes files changed, behavior, tests, risks, rollout, rollback.

## Rollout Checklist

- [ ] Feature flag exists if needed.
- [ ] Migration safe for rolling deploy.
- [ ] Backward compatibility preserved.
- [ ] Observability available before rollout.

## Rollback Checklist

- [ ] Rollback does not strand data.
- [ ] Event schema compatibility considered.
- [ ] Feature can be disabled if needed.

## Definition of Done

- [ ] No blocking architecture/security/tenancy issues.
- [ ] Tests and docs are sufficient.
- [ ] Production risk is understood.
- [ ] Review comments are specific and actionable.
