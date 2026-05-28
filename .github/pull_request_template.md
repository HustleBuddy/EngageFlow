## Describe Your Changes

*Please include a clear, concise summary of the changes and the specific issues/features they address.*

## Related Issue / Goal

- Fixes #
- Mentions #
- Part of `/goal` 

## Type of Change

- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update
- [ ] Code refactoring (no functional changes)

## Quality Assurance & Standards Checklist

### Multi-Tenancy & Isolation
- [ ] **Strict Tenant Isolation**: All database queries, Redis cache lookups, Kafka payloads, S3 files, and logs strictly include the `tenant_id` context.
- [ ] Checked that no browser-supplied `tenantId` is trusted without auth context verification.

### Observability & Security
- [ ] **PII Protection**: Confirmed that NO customer PII, transcripts, prompts, or credentials are printed in logs.
- [ ] **Structured Logging**: Structured logs carry `tenantId`, `correlationId`, and relevant metadata.
- [ ] Added/updated custom metrics or distributed traces where applicable.
- [ ] Envelope encryption is applied via KMS keys for any newly introduced sensitive columns/payloads.

### Architecture & Standards
- [ ] **Repository Structure**: Follows conventions defined in `.agents/AGENTS.md`. No domain logic leaked to shared libraries.
- [ ] **Sync vs Async Bounds**: Lightweight sync operations used for user-facing routes, heavy processing delegated asynchronously via Kafka events.
- [ ] Outbox pattern is strictly implemented for Kafka publishing inside database transactions.

### Testing & Verification
- [ ] **Unit / Integration Tests**: Added or updated test suites covering success, failure, and edge cases.
- [ ] **Isolation Tests**: Added tests specifically verifying that data from Tenant A is inaccessible to Tenant B.
- [ ] Locally verified the build (`npm run build` or `./gradlew build`) and ran test suites.

## Screen Recordings / Code Diffs (Optional)

*If this PR makes visible changes to the Agent Workspace or Customer Widget, please embed screenshots or screen recordings to demonstrate the user flow.*
