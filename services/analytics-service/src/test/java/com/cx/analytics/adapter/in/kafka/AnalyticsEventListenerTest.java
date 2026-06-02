package com.cx.analytics.adapter.in.kafka;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.cx.analytics.application.port.out.MetricsRepositoryPort;
import com.cx.analytics.domain.TenantMetrics;
import com.cx.shared.events.*;
import com.cx.shared.kernel.TenantId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import java.util.Collections;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AnalyticsEventListenerTest {
    private MetricsRepositoryPort repositoryPort;
    private ObjectMapper objectMapper;
    private AnalyticsEventListener listener;

    @BeforeEach
    void setUp() {
        repositoryPort = mock(MetricsRepositoryPort.class);
        objectMapper = new ObjectMapper();
        objectMapper.findAndRegisterModules(); // Support Instant serialization
        listener = new AnalyticsEventListener(repositoryPort, objectMapper);
    }

    @Test
    void shouldIncrementSessionsOnSessionCreatedEvent() throws Exception {
        UUID tenantUuid = UUID.randomUUID();
        SessionCreatedEvent payload = new SessionCreatedEvent(
                UUID.randomUUID(),
                tenantUuid,
                UUID.randomUUID(),
                "VIDEO",
                "WEB",
                "corr-123"
        );
        EventEnvelope<SessionCreatedEvent> envelope = EventEnvelope.create(
                "session.created",
                1,
                tenantUuid,
                UUID.randomUUID(),
                UUID.randomUUID(),
                "session-service",
                payload
        );

        String message = objectMapper.writeValueAsString(envelope);
        TenantId tenantId = new TenantId(tenantUuid);

        when(repositoryPort.findByTenantId(tenantId)).thenReturn(Optional.empty());

        listener.handleSessionLifecycle(message);

        ArgumentCaptor<TenantMetrics> captor = ArgumentCaptor.forClass(TenantMetrics.class);
        verify(repositoryPort, times(1)).save(captor.capture());
        TenantMetrics saved = captor.getValue();
        assertEquals(tenantId, saved.getTenantId());
        assertEquals(1, saved.getTotalSessions());
    }

    @Test
    void shouldIncrementCompletedSessionsOnSessionCompletedEvent() throws Exception {
        UUID tenantUuid = UUID.randomUUID();
        SessionCompletedEvent payload = new SessionCompletedEvent(
                UUID.randomUUID(),
                tenantUuid,
                150L
        );
        EventEnvelope<SessionCompletedEvent> envelope = EventEnvelope.create(
                "session.completed",
                1,
                tenantUuid,
                UUID.randomUUID(),
                UUID.randomUUID(),
                "session-service",
                payload
        );

        String message = objectMapper.writeValueAsString(envelope);
        TenantId tenantId = new TenantId(tenantUuid);

        when(repositoryPort.findByTenantId(tenantId)).thenReturn(Optional.empty());

        listener.handleSessionLifecycle(message);

        ArgumentCaptor<TenantMetrics> captor = ArgumentCaptor.forClass(TenantMetrics.class);
        verify(repositoryPort, times(1)).save(captor.capture());
        TenantMetrics saved = captor.getValue();
        assertEquals(tenantId, saved.getTenantId());
        assertEquals(1, saved.getCompletedSessions());
        assertEquals(150L, saved.getTotalDuration());
    }

    @Test
    void shouldIncrementRecordingSuccessOnRecordingCompletedEvent() throws Exception {
        UUID tenantUuid = UUID.randomUUID();
        RecordingCompletedEvent payload = new RecordingCompletedEvent(
                UUID.randomUUID(),
                UUID.randomUUID(),
                tenantUuid,
                "s3://storage/file.mp4",
                120L
        );
        EventEnvelope<RecordingCompletedEvent> envelope = EventEnvelope.create(
                "recording.completed",
                1,
                tenantUuid,
                UUID.randomUUID(),
                UUID.randomUUID(),
                "recording-service",
                payload
        );

        String message = objectMapper.writeValueAsString(envelope);
        TenantId tenantId = new TenantId(tenantUuid);

        when(repositoryPort.findByTenantId(tenantId)).thenReturn(Optional.empty());

        listener.handleRecordingLifecycle(message);

        ArgumentCaptor<TenantMetrics> captor = ArgumentCaptor.forClass(TenantMetrics.class);
        verify(repositoryPort, times(1)).save(captor.capture());
        TenantMetrics saved = captor.getValue();
        assertEquals(tenantId, saved.getTenantId());
        assertEquals(1, saved.getRecordingSuccessCount());
        assertEquals(1, saved.getTranscriptCoverageCount());
    }

    @Test
    void shouldIncrementSummaryGenerationOnSummaryGeneratedEvent() throws Exception {
        UUID tenantUuid = UUID.randomUUID();
        SummaryGeneratedEvent payload = new SummaryGeneratedEvent(
                UUID.randomUUID(),
                UUID.randomUUID(),
                tenantUuid,
                "POSITIVE",
                Collections.singletonList("follow-up")
        );
        EventEnvelope<SummaryGeneratedEvent> envelope = EventEnvelope.create(
                "summary.generated",
                1,
                tenantUuid,
                UUID.randomUUID(),
                UUID.randomUUID(),
                "ai-summary-service",
                payload
        );

        String message = objectMapper.writeValueAsString(envelope);
        TenantId tenantId = new TenantId(tenantUuid);

        when(repositoryPort.findByTenantId(tenantId)).thenReturn(Optional.empty());

        listener.handleSummaryLifecycle(message);

        ArgumentCaptor<TenantMetrics> captor = ArgumentCaptor.forClass(TenantMetrics.class);
        verify(repositoryPort, times(1)).save(captor.capture());
        TenantMetrics saved = captor.getValue();
        assertEquals(tenantId, saved.getTenantId());
        assertEquals(1, saved.getSummaryGenerationCount());
    }
}
