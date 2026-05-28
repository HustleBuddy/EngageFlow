# Skill Overview: fintech-kyc-verification

The `fintech-kyc-verification` skill module guides AI coding agents in extending, maintaining, or modifying remote customer identity verification capabilities on the EngageFlow platform. 

Identity verification is a high-assurance domain. AI assistance, automated document OCR, and biometric matching serve as **first-line validation suggestion engines** that structure customer input and check authenticity. Platform logic enforces database-backed isolation and strict thresholds, and provides a guaranteed, context-rich human-agent handoff whenever automated steps fail or yield low confidence scores.

## Context Boundaries

This skill is bounded by:
- **Tenant Scope**: A verification session belongs to exactly one tenant (`tenant_id`), matching active subscription boundaries.
- **Biometric Processing Scope**: Facial matching compares a live frame with a portrait extracted from a physical document. It does not perform general facial surveillance or cross-tenant matching.
- **Outbox Invariants**: Any successful verification or status transition MUST emit a transactional outbox event (e.g., `kyc.verification.completed`, `kyc.verification.failed`) after saving the state durably to PostgreSQL.
- **PII Retentional Bounds**: Sensitive PII is encrypted at rest using tenant-specific KMS envelope keys. General logs and AI model payloads must redact sensitive OCR fields.

## Core Domain Vocabulary
- **Verification Session**: A single KYC workflow tracking a customer's progress across multiple validation steps.
- **Verification Step**: An individual validation segment (e.g., `DOCUMENT_OCR`, `BIOMETRIC_FACE_MATCH`, `LIVENESS_CHECK`) associated with a confidence score and status.
- **KMS Key Reference**: A unique identifier linking a tenant's verification data to their secure AWS KMS encryption key.
- **Audit Signature**: A cryptographically signed record proving a customer provided consent for recording and biometric verification.
