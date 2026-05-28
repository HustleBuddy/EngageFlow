# Checklist: kafka-consumer

- [ ] Event represents a fact.
- [ ] Envelope includes tenant id, event id, schema version, correlation id.
- [ ] Producer uses outbox or equivalent.
- [ ] Consumer is idempotent.
- [ ] Retry and DLT behavior are configured.
- [ ] Metrics and structured logs are present.
- [ ] Schema compatibility is tested.

