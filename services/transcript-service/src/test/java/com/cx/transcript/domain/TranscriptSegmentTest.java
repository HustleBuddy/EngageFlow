package com.cx.transcript.domain;

import com.cx.shared.kernel.TenantId;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class TranscriptSegmentTest {

    @Test
    void shouldCreateTranscriptSegmentWithValidProperties() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();

        TranscriptSegment segment = TranscriptSegment.createNew(
                tenantId,
                sessionId,
                SpeakerType.CUSTOMER,
                "Hello, I need help with my policy.",
                0.0,
                3.5,
                0.98
        );

        assertNotNull(segment.getId());
        assertEquals(tenantId, segment.getTenantId());
        assertEquals(sessionId, segment.getSessionId());
        assertEquals(SpeakerType.CUSTOMER, segment.getSpeaker());
        assertEquals("Hello, I need help with my policy.", segment.getText());
        assertEquals(0.0, segment.getStartTime());
        assertEquals(3.5, segment.getEndTime());
        assertEquals(0.98, segment.getConfidence());
        assertNotNull(segment.getCreatedAt());
    }

    @Test
    void shouldThrowExceptionWhenTextIsBlankOrNull() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();

        assertThrows(NullPointerException.class, () -> 
                TranscriptSegment.createNew(tenantId, sessionId, SpeakerType.AGENT, null, 0.0, 1.0, 0.95));

        assertThrows(IllegalArgumentException.class, () -> 
                TranscriptSegment.createNew(tenantId, sessionId, SpeakerType.AGENT, "   ", 0.0, 1.0, 0.95));
    }

    @Test
    void shouldThrowExceptionWhenStartTimeIsNegative() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();

        assertThrows(IllegalArgumentException.class, () -> 
                TranscriptSegment.createNew(tenantId, sessionId, SpeakerType.CUSTOMER, "Hello", -1.0, 1.0, 0.95));
    }

    @Test
    void shouldThrowExceptionWhenEndTimeIsLessThanStartTime() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();

        assertThrows(IllegalArgumentException.class, () -> 
                TranscriptSegment.createNew(tenantId, sessionId, SpeakerType.CUSTOMER, "Hello", 2.0, 1.0, 0.95));
    }

    @Test
    void shouldThrowExceptionWhenConfidenceIsOutOfBounds() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();

        assertThrows(IllegalArgumentException.class, () -> 
                TranscriptSegment.createNew(tenantId, sessionId, SpeakerType.CUSTOMER, "Hello", 0.0, 1.0, -0.1));

        assertThrows(IllegalArgumentException.class, () -> 
                TranscriptSegment.createNew(tenantId, sessionId, SpeakerType.CUSTOMER, "Hello", 0.0, 1.0, 1.05));
    }
}
