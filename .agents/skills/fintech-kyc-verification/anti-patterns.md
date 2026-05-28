# Anti-Patterns: fintech-kyc-verification

Developers must actively avoid the following bad practices in verification features:

- **Vector Search without Tenant Namespace**: Querying the Vector Database for verification rules, knowledge excerpts, or compliance policies without first applying the `tenantId` metadata filter at vector-search runtime.
- **Storing Biometric Data in Raw Logs**: Printing raw face embeddings (vectors), Base64 document captures, or extracted OCR JSON payloads inside general application log traces.
- **Unbounded Retries on Biometric Providers**: Failing biometric calls and running infinite automated retries without registering failure states, locking out the user, or escalating to human handoff.
- **Bypassing the Transactional Outbox**: Mutating the verification state database row while publishing the completion Kafka event directly from a controller instead of saving it inside the same database transaction via an outbox record.
- **Allowing the Browser to Issue JWTs**: Enabling the customer widget to directly request room names or sign Jitsi tokens without backend authentication and tenant verification context.
- **Hardcoding KYC Logic in Core Session Orchestrator**: Writing custom OCR extraction or facial match code directly into `SessionService.java`. Keep `SessionService` strictly as a lightweight state engine that triggers external Verification Steps and registers outcomes.
