# Observability Guidance: spring-boot-service

- Emit structured JSON logs in production.
- Add metrics for API latency, use case success/failure, validation failure, downstream errors, and retries.
- Propagate trace context through REST and Kafka.
- Never add PII, raw transcript, prompt text, tokens, or Jitsi JWTs to logs or spans.

