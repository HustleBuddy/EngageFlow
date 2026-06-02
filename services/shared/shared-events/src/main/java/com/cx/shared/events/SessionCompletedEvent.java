package com.cx.shared.events;

import java.util.UUID;

public record SessionCompletedEvent(
        UUID sessionId,
        UUID tenantId,
        long durationSeconds
) {}
