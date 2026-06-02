package com.cx.shared.events;

import java.util.UUID;

public record RecordingCompletedEvent(
        UUID recordingId,
        UUID sessionId,
        UUID tenantId,
        String storagePath,
        long durationSeconds
) {}
