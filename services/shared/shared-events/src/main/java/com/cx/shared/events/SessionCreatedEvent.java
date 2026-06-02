package com.cx.shared.events;

import java.util.UUID;

public record SessionCreatedEvent(
        UUID sessionId,
        UUID tenantId,
        UUID customerId,
        String sessionType,
        String channel,
        String correlationId
) {}
