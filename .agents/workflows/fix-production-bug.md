# Workflow: Fix Production Bug

## Purpose

Resolve production defects with minimum blast radius while preserving root-cause clarity and long-term maintainability.

## Prerequisites

- Capture incident symptoms, affected tenants, timeframe, correlation ids, and impacted workflows.
- Identify whether the issue affects session creation, Jitsi join, transcript, recording, AI, routing, notifications, analytics, or compliance.
- Check dashboards, logs, traces, Kafka lag, DLTs, and recent deployments.

## Required Architecture Checks

- [ ] Root cause is mapped to owning service/app.
- [ ] Fix does not bypass domain or tenant boundaries.
- [ ] Temporary mitigation is clearly separated from permanent fix.
- [ ] Data repair/reconciliation is considered.

## Required Coding Steps

1. Reproduce with focused test or fixture.
2. Add failing test first where practical.
3. Implement smallest safe fix.
4. Add defensive observability if the failure was hard to detect.
5. Add migration or reconciliation only if needed.
6. Document operational impact.

## Observability Requirements

- Add or improve logs, metrics, and traces for the failure mode.
- Ensure dashboards can confirm recovery.
- Add alert if recurrence would be user-impacting.

## Security Requirements

- Do not dump sensitive production data into tests or logs.
- Preserve tenant isolation during debugging and repair.
- Audit manual data corrections.

## Testing Requirements

- Regression test for the bug.
- Tenant isolation test if the bug touches data access.
- Integration test if the bug involves DB/Kafka/Redis/provider behavior.
- Manual verification steps for production-like environment.

## Documentation Requirements

- Update runbook if detection or mitigation changed.
- Record architecture decision if fix changes service boundaries.
- Document data repair steps if used.

## Rollout Checklist

- [ ] Fix is low blast radius.
- [ ] Metrics confirm issue stops.
- [ ] Support/customer impact notes are prepared if needed.
- [ ] Reconciliation job is monitored if used.

## Rollback Checklist

- [ ] Code rollback is safe.
- [ ] Data changes can be reversed or compensated.
- [ ] Feature flag/kill switch exists for risky behavior.

## Definition of Done

- [ ] Root cause understood.
- [ ] Regression test added.
- [ ] Fix deployed safely.
- [ ] Observability improved.
- [ ] Follow-up work captured.

