package com.cx.shared.events;

import java.util.List;
import java.util.UUID;

public record SummaryGeneratedEvent(
        UUID summaryId,
        UUID sessionId,
        UUID tenantId,
        String sentiment,
        List<String> tags
) {}
