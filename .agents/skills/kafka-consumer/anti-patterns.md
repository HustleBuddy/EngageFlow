# Anti-Patterns: kafka-consumer

- Events named as commands.
- Consumers without idempotency.
- Publishing before database commit.
- Infinite retries for poison messages.
- One generic topic for all domains.
- Payloads without tenant id.
- Logging full event payloads with transcript or PII.

