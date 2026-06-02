package com.cx.recording.application.usecase;

import com.cx.recording.application.port.in.StopRecordingUseCase;
import com.cx.recording.application.port.out.RecordingRepositoryPort;
import com.cx.recording.application.port.out.StoragePort;
import com.cx.recording.domain.Recording;
import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Transactional
public class StopRecordingService implements StopRecordingUseCase {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(StopRecordingService.class);
    private final RecordingRepositoryPort repositoryPort;
    private final StoragePort storagePort;
    private final org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate;

    public StopRecordingService(RecordingRepositoryPort repositoryPort, StoragePort storagePort, org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate) {
        this.repositoryPort = repositoryPort;
        this.storagePort = storagePort;
        this.kafkaTemplate = kafkaTemplate;
    }

    @Override
    public void stopRecording(UUID sessionId) {
        TenantId tenantId = TenantContext.requireTenantId();

        Recording recording = repositoryPort.findByTenantIdAndSessionId(tenantId, sessionId)
                .orElseThrow(() -> new IllegalArgumentException("No active recording found for session " + sessionId));

        // Generate dummy recording data (mock MP4 bytes) for uploads
        byte[] mockMp4Bytes = "MOCK_MP4_AUDIO_VIDEO_STREAM".getBytes();
        String fileName = "session-" + sessionId + "-" + recording.getId().toString() + ".mp4";

        // Upload to S3/MinIO
        String objectKey = storagePort.uploadRecording(sessionId, mockMp4Bytes, fileName);

        // Assume call duration is 120 seconds for simulation, or calculate based on timestamps
        int simulatedDurationSeconds = 120;

        recording.complete(objectKey, simulatedDurationSeconds);

        Recording saved = repositoryPort.save(recording);

        // Broadcast recording.completed event
        try {
            com.cx.shared.events.RecordingCompletedEvent payload = new com.cx.shared.events.RecordingCompletedEvent(
                    saved.getId().value(),
                    saved.getSessionId(),
                    saved.getTenantId().value(),
                    saved.getRecordingUrl(),
                    saved.getDuration()
            );
            com.cx.shared.events.EventEnvelope<com.cx.shared.events.RecordingCompletedEvent> envelope = com.cx.shared.events.EventEnvelope.create(
                    "recording.completed",
                    1,
                    saved.getTenantId().value(),
                    UUID.randomUUID(),
                    UUID.randomUUID(),
                    "recording-service",
                    payload
            );
            kafkaTemplate.send("engageflow.recording.lifecycle", saved.getTenantId().value().toString(), envelope);
            log.info("Broadcasted recording.completed event for recording: {}", saved.getId());
        } catch (Exception e) {
            log.error("Failed to broadcast recording.completed event: {}", e.getMessage(), e);
        }
    }
}
