# Developer Checklist: fintech-kyc-verification

Developer agents and engineers modifying or building KYC capabilities must verify each of the following points before committing code:

## Multi-Tenancy & Isolation
- [ ] Every SQL query, Redis cache look-up, and Kafka payload includes an explicit, validated `tenant_id` context.
- [ ] Document image uploads are stored in an S3 folder structured as: `s3://cx-recordings/{environment}/tenant/{tenantId}/session/{sessionId}/kyc/...`
- [ ] No customer profile, document portrait, or OCR record is fetched without active tenant context matching the authenticated session.

## Data Encryption & Compliance
- [ ] Base64 document images, portrait crops, or extracted JSON details are NEVER persisted in raw, unencrypted columns.
- [ ] Sensitive payloads are envelope-encrypted at rest using a KMS key mapped to the specific `tenant_id`.
- [ ] Recording and biometric matching ONLY proceed if active consent (`compliance.consent.recorded` event) has been logged.

## Error Handling & Resiliency
- [ ] OCR, liveness detection, and facial matching timeouts are strictly configured (under 5 seconds for interactive steps).
- [ ] Temporary service outages (e.g. external biometric provider offline) do not crash the call; they route the session immediately to `PENDING_HUMAN_REVIEW` mode.
- [ ] Outbox events are persisted in the same PostgreSQL transaction block as the status updates to guarantee eventually consistent delivery to downstream Kafka topics.
