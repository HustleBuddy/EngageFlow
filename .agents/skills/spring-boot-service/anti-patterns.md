# Anti-Patterns: spring-boot-service

- Fat controllers with business workflows.
- JPA entities exposed as API DTOs.
- Provider SDKs in domain or application packages.
- Generic `CommonService` classes.
- Repository methods that omit tenant id.
- `@Transactional` spanning unrelated service calls.
- Logging request payloads containing transcript, prompt, token, or PII data.

