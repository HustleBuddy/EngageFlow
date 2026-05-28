# Security: fintech-kyc-verification

Identity verification processes handle highly sensitive Customer PII. Developers must adhere to these absolute security rules:

## 1. PII Redaction in Logging & Payloads
- **Never Log Sensitive OCR Values**: Standard application logs (e.g. logback, log4j) must never output fields like ID numbers, date of birth, names, or addresses. Use redacted masks: `[firstName=A***, lastName=P***, documentNumber=*********]`.
- **LLM Payload Isolation**: When calling external LLM endpoints for OCR parsing or intent validation, do not send direct, unredacted customer profile details unless the provider is certified under strict HIPAA/SOC2 enterprise-tier pipelines, and only send fields necessary for current decisioning.

## 2. Cryptographic Envelope Encryption
All verification data recorded in the `kyc_verification_steps` database table (specifically `encrypted_payload`) must be encrypted using the tenant's KMS key:
1. **Generate Data Key**: Call AWS KMS to generate a unique data key using the tenant's master KMS key.
2. **Local Encryption**: Encrypt the payload locally using AES-GCM-256.
3. **Store Sealed Payload**: Persist the encrypted payload byte array and the encrypted data key reference in the database.
4. **Access Control**: Decryption keys are loaded temporarily in memory only when an authorized human agent opens the specific customer ticket in the workspace.

## 3. RBAC & Participant Authorization
- **Role-Scoped Jitsi Join Tokens**: Customers are given participant tokens with least-privilege permissions (no screen share, no recording controls, restricted chat).
- **Agent Verification Rights**: Only agents carrying the `ROLE_KYC_VERIFIER` role in their authenticated JWT context can call the decrypters or manual approval endpoints.
- **Fraud Alerts**: Multiple failed biometric match attempts in a single session (e.g., attemptCount > 3) must immediately raise a high-severity fraud audit flag and lock the session from further automated checks.
