package com.cx.recording.application.usecase;

import com.cx.recording.application.port.in.StartRecordingUseCase;
import com.cx.recording.application.port.out.RecordingRepositoryPort;
import com.cx.recording.domain.Recording;
import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;
import java.util.UUID;

@Transactional
public class StartRecordingService implements StartRecordingUseCase {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(StartRecordingService.class);
    private final RecordingRepositoryPort repositoryPort;
    private final org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate;

    public StartRecordingService(RecordingRepositoryPort repositoryPort, org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate) {
        this.repositoryPort = repositoryPort;
        this.kafkaTemplate = kafkaTemplate;
    }

    @Override
    public void startRecording(UUID sessionId) {
        TenantId tenantId = TenantContext.requireTenantId();

        Optional<Recording> existing = repositoryPort.findByTenantIdAndSessionId(tenantId, sessionId);
        if (existing.isPresent()) {
            Recording recording = existing.get();
            // If it was already completed or recording, don't restart
            if (recording.getStatus() == com.cx.recording.domain.RecordingStatus.FAILED) {
                recording.fail(); // Reset to starting/retrying
            } else {
                return; // Already exists and is active/complete
            }
        }

        Recording recording = Recording.createNew(tenantId, sessionId);
        // Instantly transition to RECORDING state to represent active status
        recording.transitionToRecording();

        Recording saved = repositoryPort.save(recording);

        // Broadcast recording.started event
        try {
            com.cx.shared.events.RecordingStartedEvent payload = new com.cx.shared.events.RecordingStartedEvent(
                    saved.getId().value(),
                    saved.getSessionId(),
                    saved.getTenantId().value()
            );
            com.cx.shared.events.EventEnvelope<com.cx.shared.events.RecordingStartedEvent> envelope = com.cx.shared.events.EventEnvelope.create(
                    "recording.started",
                    1,
                    saved.getTenantId().value(),
                    UUID.randomUUID(),
                    UUID.randomUUID(),
                    "recording-service",
                    payload
            );
            kafkaTemplate.send("engageflow.recording.lifecycle", saved.getTenantId().value().toString(), envelope);
            log.info("Broadcasted recording.started event for recording: {}", saved.getId());
        } catch (Exception e) {
            log.error("Failed to broadcast recording.started event: {}", e.getMessage(), e);
        }
    }
}
