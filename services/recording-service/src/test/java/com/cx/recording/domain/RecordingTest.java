package com.cx.recording.domain;

import com.cx.shared.kernel.TenantId;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class RecordingTest {

    @Test
    void shouldCreateNewRecordingWithCorrectDefaults() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();

        Recording recording = Recording.createNew(tenantId, sessionId);

        assertNotNull(recording.getId());
        assertEquals(tenantId, recording.getTenantId());
        assertEquals(sessionId, recording.getSessionId());
        assertNull(recording.getRecordingUrl());
        assertEquals(0, recording.getDuration());
        assertEquals(RecordingStatus.STARTING, recording.getStatus());
        assertNotNull(recording.getCreatedAt());
        assertNotNull(recording.getUpdatedAt());
    }

    @Test
    void shouldTransitionToRecordingFromStarting() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();
        Recording recording = Recording.createNew(tenantId, sessionId);

        recording.transitionToRecording();

        assertEquals(RecordingStatus.RECORDING, recording.getStatus());
    }

    @Test
    void shouldThrowExceptionWhenTransitioningToRecordingFromNonStartingState() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();
        Recording recording = Recording.createNew(tenantId, sessionId);

        recording.transitionToRecording();

        assertThrows(IllegalStateException.class, recording::transitionToRecording);
    }

    @Test
    void shouldCompleteRecordingFromRecordingState() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();
        Recording recording = Recording.createNew(tenantId, sessionId);
        recording.transitionToRecording();

        String url = "s3://bucket/recording.mp4";
        recording.complete(url, 120);

        assertEquals(RecordingStatus.COMPLETED, recording.getStatus());
        assertEquals(url, recording.getRecordingUrl());
        assertEquals(120, recording.getDuration());
    }

    @Test
    void shouldThrowExceptionWhenCompletingWithNegativeDuration() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();
        Recording recording = Recording.createNew(tenantId, sessionId);
        recording.transitionToRecording();

        assertThrows(IllegalArgumentException.class, () -> recording.complete("url", -1));
    }

    @Test
    void shouldFailRecordingCorrectly() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();
        Recording recording = Recording.createNew(tenantId, sessionId);

        recording.fail();

        assertEquals(RecordingStatus.FAILED, recording.getStatus());
    }
}
