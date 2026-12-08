package com.cx.recording.adapter.out.persistence;

import com.cx.recording.application.port.out.RecordingRepositoryPort;
import com.cx.recording.domain.Recording;
import com.cx.recording.domain.RecordingId;
import com.cx.shared.kernel.TenantId;
import org.springframework.stereotype.Component;
import java.util.Optional;
import java.util.UUID;

@Component
public class RecordingPersistenceAdapter implements RecordingRepositoryPort {
    private final JpaRecordingRepository repository;

    public RecordingPersistenceAdapter(JpaRecordingRepository repository) {
        this.repository = repository;
    }

    @Override
    public Recording save(Recording recording) {
        RecordingEntity entity = toEntity(recording);
        RecordingEntity saved = repository.save(entity);
        return toDomain(saved);
    }

    @Override
    public Optional<Recording> findByTenantIdAndSessionId(TenantId tenantId, UUID sessionId) {
        return repository.findByTenantIdAndSessionId(tenantId.value(), sessionId)
                .map(this::toDomain);
    }

    private RecordingEntity toEntity(Recording domain) {
        return new RecordingEntity(
                domain.getId().value(),
                domain.getTenantId().value(),
                domain.getSessionId(),
                domain.getRecordingUrl(),
                domain.getDuration(),
                domain.getStatus(),
                domain.getCreatedAt(),
                domain.getUpdatedAt()
        );
    }

    private Recording toDomain(RecordingEntity entity) {
        return new Recording(
                new RecordingId(entity.getId()),
                new TenantId(entity.getTenantId()),
                entity.getSessionId(),
                entity.getRecordingUrl(),
                entity.getDuration(),
                entity.getStatus(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
