package com.cx.recording.application.usecase;

import com.cx.recording.application.port.in.GetRecordingsUseCase;
import com.cx.recording.application.port.out.RecordingRepositoryPort;
import com.cx.recording.application.port.out.StoragePort;
import com.cx.recording.domain.Recording;
import com.cx.recording.domain.RecordingStatus;
import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;
import java.util.UUID;

@Transactional(readOnly = true)
public class GetRecordingsService implements GetRecordingsUseCase {
    private final RecordingRepositoryPort repositoryPort;
    private final StoragePort storagePort;

    public GetRecordingsService(RecordingRepositoryPort repositoryPort, StoragePort storagePort) {
        this.repositoryPort = repositoryPort;
        this.storagePort = storagePort;
    }

    @Override
    public Optional<Recording> getRecording(UUID sessionId) {
        TenantId tenantId = TenantContext.requireTenantId();

        return repositoryPort.findByTenantIdAndSessionId(tenantId, sessionId)
                .map(recording -> {
                    if (recording.getStatus() == RecordingStatus.COMPLETED && recording.getRecordingUrl() != null) {
                        // Generate temporary pre-signed URL valid for 15 minutes
                        String presignedUrl = storagePort.generatePresignedUrl(recording.getRecordingUrl());
                        return new Recording(
                                recording.getId(),
                                recording.getTenantId(),
                                recording.getSessionId(),
                                presignedUrl,
                                recording.getDuration(),
                                recording.getStatus(),
                                recording.getCreatedAt(),
                                recording.getUpdatedAt()
                        );
                    }
                    return recording;
                });
    }
}
