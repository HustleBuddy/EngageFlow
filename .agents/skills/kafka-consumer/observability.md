# Observability Guidance: kafka-consumer

Emit metrics:

- consumed count
- processing duration
- retry count
- DLT count
- lag

Logs must include event id, event type, tenant id, topic, partition, offset, and correlation id.

