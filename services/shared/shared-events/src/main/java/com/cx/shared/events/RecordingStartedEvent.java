package com.cx.shared.events;

import java.util.UUID;

public record RecordingStartedEvent(
        UUID recordingId,
        UUID sessionId,
        UUID tenantId
) {}
