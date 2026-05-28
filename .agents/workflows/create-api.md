# Workflow: Create API

## Purpose

Define a safe process for adding or changing EngageFlow REST APIs.

## Prerequisites

- Confirm the owning service.
- Confirm the API belongs in synchronous request/response flow.
- Read `docs/standards/backend-standards.md`.
- Check existing OpenAPI conventions.

## Required Architecture Checks

- [ ] API maps to a single owning service.
- [ ] Resource name uses domain language.
- [ ] Tenant context comes from auth/entry token, not request body.
- [ ] Idempotency is required for retryable commands.
- [ ] Long-running work is moved to Kafka/worker flow.

## Required Coding Steps

1. Define request/response DTOs.
2. Add validation annotations and domain validation.
3. Add controller method.
4. Add command/query and use case.
5. Add persistence or adapter changes behind ports.
6. Add error mapping.
7. Update OpenAPI and typed clients.

## Observability Requirements

- Log API start/end at appropriate level.
- Emit latency, success, validation failure, auth failure, and downstream failure metrics.
- Include `X-Correlation-Id`.

## Security Requirements

- Authenticate all non-public APIs.
- Validate signed customer entry token for public widget flows.
- Authorize by role, tenant, and resource relationship.
- Avoid exposing provider internals or Jitsi JWT metadata beyond join contract.

## Testing Requirements

- Controller contract tests.
- Use case tests.
- Tenant isolation tests.
- Validation and error response tests.
- Idempotency tests where applicable.

## Documentation Requirements

- Update OpenAPI.
- Add request/response examples.
- Document error codes.
- Update frontend API client docs if generated clients change.

## Rollout Checklist

- [ ] API is backward compatible or versioned.
- [ ] Rate limits are configured.
- [ ] Dashboard/metrics are visible.
- [ ] Clients are updated safely.

## Rollback Checklist

- [ ] Old clients still work.
- [ ] New API can be disabled or hidden if needed.
- [ ] Schema changes do not block rollback.

## Definition of Done

- [ ] API is documented, validated, authorized, observable, and tested.
- [ ] Error response follows platform envelope.
- [ ] Tenant isolation cannot be bypassed.

