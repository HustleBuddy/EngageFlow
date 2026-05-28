# Checklist: spring-boot-service

- [ ] Package structure follows hexagonal architecture.
- [ ] Domain code has no Spring/JPA dependencies.
- [ ] Use case accepts explicit command/query.
- [ ] Tenant context is mandatory.
- [ ] Repository methods include tenant filters.
- [ ] Errors map to platform error envelope.
- [ ] Logs, metrics, and traces include correlation id.
- [ ] Unit and integration tests are present.

