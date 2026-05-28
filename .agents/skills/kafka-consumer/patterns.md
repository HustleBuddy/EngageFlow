# Patterns: kafka-consumer

## Event Envelope

```java
public record EventEnvelope<T>(
        UUID eventId,
        String eventType,
        int schemaVersion,
        UUID tenantId,
        Instant occurredAt,
        UUID correlationId,
        UUID causationId,
        String producer,
        T payload
) {}
```

## Idempotent Consumer

```java
@Transactional
public void handle(EventEnvelope<SessionCompleted> event) {
    if (processedEventRepository.exists(event.eventId())) {
        return;
    }
    tenantGuard.requireTenant(event.tenantId());
    useCase.handle(event.payload());
    processedEventRepository.markProcessed(event.eventId());
}
```

## Topic Naming

```text
cx.session.events.v1
cx.transcript.events.v1
cx.ai.events.v1
```

