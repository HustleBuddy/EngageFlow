# Security Guidance: kafka-consumer

- Validate tenant id before processing.
- Exclude secrets and raw PII from payloads.
- Use Kafka ACLs per service.
- Do not expose DLT payloads to broad operators if they may contain sensitive metadata.

