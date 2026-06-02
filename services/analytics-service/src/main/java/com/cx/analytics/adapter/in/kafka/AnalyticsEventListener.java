package com.cx.analytics.adapter.in.kafka;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.cx.analytics.application.port.out.MetricsRepositoryPort;
import com.cx.analytics.domain.TenantMetrics;
import com.cx.shared.events.*;
import com.cx.shared.kernel.TenantId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Component
public class AnalyticsEventListener {
    private static final Logger log = LoggerFactory.getLogger(AnalyticsEventListener.class);
    
    private final MetricsRepositoryPort repositoryPort;
    private final ObjectMapper objectMapper;

    public AnalyticsEventListener(MetricsRepositoryPort repositoryPort, ObjectMapper objectMapper) {
        this.repositoryPort = repositoryPort;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(topics = "engageflow.session.lifecycle", groupId = "analytics-group")
    @Transactional
    public void handleSessionLifecycle(String message) {
        log.info("Received session lifecycle message: {}", message);
        try {
            if (message.contains("\"eventType\":\"session.created\"")) {
                EventEnvelope<SessionCreatedEvent> envelope = objectMapper.readValue(message, new TypeReference<EventEnvelope<SessionCreatedEvent>>() {});
                processSessionCreated(envelope);
            } else if (message.contains("\"eventType\":\"session.completed\"")) {
                EventEnvelope<SessionCompletedEvent> envelope = objectMapper.readValue(message, new TypeReference<EventEnvelope<SessionCompletedEvent>>() {});
                processSessionCompleted(envelope);
            }
        } catch (Exception e) {
            log.error("Failed to parse or process session lifecycle event: {}", e.getMessage(), e);
        }
    }

    @KafkaListener(topics = "engageflow.recording.lifecycle", groupId = "analytics-group")
    @Transactional
    public void handleRecordingLifecycle(String message) {
        log.info("Received recording lifecycle message: {}", message);
        try {
            if (message.contains("\"eventType\":\"recording.completed\"")) {
                EventEnvelope<RecordingCompletedEvent> envelope = objectMapper.readValue(message, new TypeReference<EventEnvelope<RecordingCompletedEvent>>() {});
                processRecordingCompleted(envelope);
            }
        } catch (Exception e) {
            log.error("Failed to parse or process recording lifecycle event: {}", e.getMessage(), e);
        }
    }

    @KafkaListener(topics = "engageflow.summary.lifecycle", groupId = "analytics-group")
    @Transactional
    public void handleSummaryLifecycle(String message) {
        log.info("Received summary lifecycle message: {}", message);
        try {
            if (message.contains("\"eventType\":\"summary.generated\"")) {
                EventEnvelope<SummaryGeneratedEvent> envelope = objectMapper.readValue(message, new TypeReference<EventEnvelope<SummaryGeneratedEvent>>() {});
                processSummaryGenerated(envelope);
            }
        } catch (Exception e) {
            log.error("Failed to parse or process summary lifecycle event: {}", e.getMessage(), e);
        }
    }

    private void processSessionCreated(EventEnvelope<SessionCreatedEvent> envelope) {
        UUID tenantUuid = envelope.tenantId();
        TenantId tenantId = new TenantId(tenantUuid);
        log.info("Processing session.created for tenant: {}", tenantId);
        
        TenantMetrics metrics = repositoryPort.findByTenantId(tenantId)
                .orElseGet(() -> TenantMetrics.createNew(tenantId));
                
        metrics.incrementTotalSessions();
        repositoryPort.save(metrics);
        log.info("Incremented total sessions for tenant: {}. Total: {}", tenantId, metrics.getTotalSessions());
    }

    private void processSessionCompleted(EventEnvelope<SessionCompletedEvent> envelope) {
        UUID tenantUuid = envelope.tenantId();
        TenantId tenantId = new TenantId(tenantUuid);
        SessionCompletedEvent payload = envelope.payload();
        long duration = payload.durationSeconds();
        
        log.info("Processing session.completed for tenant: {} with duration: {}s", tenantId, duration);
        
        TenantMetrics metrics = repositoryPort.findByTenantId(tenantId)
                .orElseGet(() -> TenantMetrics.createNew(tenantId));
                
        metrics.incrementCompletedSessions(duration);
        repositoryPort.save(metrics);
        log.info("Completed session for tenant: {}. Completed count: {}, Total Duration: {}", tenantId, metrics.getCompletedSessions(), metrics.getTotalDuration());
    }

    private void processRecordingCompleted(EventEnvelope<RecordingCompletedEvent> envelope) {
        UUID tenantUuid = envelope.tenantId();
        TenantId tenantId = new TenantId(tenantUuid);
        log.info("Processing recording.completed for tenant: {}", tenantId);
        
        TenantMetrics metrics = repositoryPort.findByTenantId(tenantId)
                .orElseGet(() -> TenantMetrics.createNew(tenantId));
                
        metrics.incrementRecordingSuccess();
        metrics.incrementTranscriptCoverage();
        
        repositoryPort.save(metrics);
        log.info("Recording success incremented for tenant: {}. Total successes: {}", tenantId, metrics.getRecordingSuccessCount());
    }

    private void processSummaryGenerated(EventEnvelope<SummaryGeneratedEvent> envelope) {
        UUID tenantUuid = envelope.tenantId();
        TenantId tenantId = new TenantId(tenantUuid);
        log.info("Processing summary.generated for tenant: {}", tenantId);
        
        TenantMetrics metrics = repositoryPort.findByTenantId(tenantId)
                .orElseGet(() -> TenantMetrics.createNew(tenantId));
                
        metrics.incrementSummaryGeneration();
        repositoryPort.save(metrics);
        log.info("Summary generation incremented for tenant: {}. Total summaries: {}", tenantId, metrics.getSummaryGenerationCount());
    }
}
