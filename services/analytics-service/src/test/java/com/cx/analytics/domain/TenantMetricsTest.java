package com.cx.analytics.domain;

import com.cx.shared.kernel.TenantId;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class TenantMetricsTest {

    @Test
    void shouldCreateNewTenantMetrics() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        TenantMetrics metrics = TenantMetrics.createNew(tenantId);

        assertEquals(tenantId, metrics.getTenantId());
        assertEquals(0, metrics.getTotalSessions());
        assertEquals(0, metrics.getCompletedSessions());
        assertEquals(0, metrics.getTotalDuration());
        assertEquals(0, metrics.getRecordingSuccessCount());
        assertEquals(0, metrics.getTranscriptCoverageCount());
        assertEquals(0, metrics.getSummaryGenerationCount());
        assertNotNull(metrics.getUpdatedAt());
    }

    @Test
    void shouldIncrementSessionsCorrectly() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        TenantMetrics metrics = TenantMetrics.createNew(tenantId);

        metrics.incrementTotalSessions();
        assertEquals(1, metrics.getTotalSessions());

        metrics.incrementCompletedSessions(120L);
        assertEquals(1, metrics.getCompletedSessions());
        assertEquals(120L, metrics.getTotalDuration());

        metrics.incrementRecordingSuccess();
        assertEquals(1, metrics.getRecordingSuccessCount());

        metrics.incrementTranscriptCoverage();
        assertEquals(1, metrics.getTranscriptCoverageCount());

        metrics.incrementSummaryGeneration();
        assertEquals(1, metrics.getSummaryGenerationCount());
    }

    @Test
    void shouldThrowExceptionWhenNegativeValuesArePassed() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        assertThrows(IllegalArgumentException.class, () ->
                new TenantMetrics(tenantId, -1, 0, 0, 0, 0, 0, java.time.Instant.now())
        );

        TenantMetrics metrics = TenantMetrics.createNew(tenantId);
        assertThrows(IllegalArgumentException.class, () -> metrics.incrementCompletedSessions(-10L));
    }
}
