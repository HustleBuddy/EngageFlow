# Patterns: spring-boot-service

## Thin Controller

```java
@RestController
@RequestMapping("/api/v1/sessions")
final class SessionController {
    private final CreateCustomerSessionUseCase createCustomerSession;

    @PostMapping
    ResponseEntity<CreateSessionResponse> create(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateSessionRequest request,
            AuthenticatedTenant tenant) {
        var command = request.toCommand(tenant.tenantId(), idempotencyKey);
        var result = createCustomerSession.handle(command);
        return ResponseEntity.status(HttpStatus.CREATED).body(CreateSessionResponse.from(result));
    }
}
```

## Use Case Boundary

- Accept command/query records.
- Validate tenant and permissions.
- Run one transactional consistency boundary.
- Call outbound ports, not SDKs.
- Publish events through outbox.

## Domain State

Use enums for lifecycle state and explicit transition methods.

