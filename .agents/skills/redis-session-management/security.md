# Security Guidance: redis-session-management

- Do not store raw PII, prompts, transcripts, tokens, or JWTs unless explicitly approved and encrypted.
- Scope keys by tenant.
- Restrict Redis network access.
- Use TLS/auth where supported.

