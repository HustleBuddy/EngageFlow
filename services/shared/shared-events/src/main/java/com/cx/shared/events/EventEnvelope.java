package com.cx.shared.events;

import java.time.Instant;
import java.util.UUID;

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
) {
    public static <T> EventEnvelope<T> create(String eventType, int schemaVersion, UUID tenantId, UUID correlationId, UUID causationId, String producer, T payload) {
        return new EventEnvelope<>(
                UUID.randomUUID(),
                eventType,
                schemaVersion,
                tenantId,
                Instant.now(),
                correlationId,
                causationId,
                producer,
                payload
        );
    }
}
