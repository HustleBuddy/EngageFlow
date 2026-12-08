package com.cx.transcript.adapter.out.persistence;

import com.cx.shared.kernel.TenantId;
import com.cx.transcript.application.port.out.TranscriptRepositoryPort;
import com.cx.transcript.domain.TranscriptSegment;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class TranscriptPersistenceAdapter implements TranscriptRepositoryPort {
    private final JpaTranscriptSegmentRepository repository;

    public TranscriptPersistenceAdapter(JpaTranscriptSegmentRepository repository) {
        this.repository = repository;
    }

    @Override
    public TranscriptSegment save(TranscriptSegment segment) {
        TranscriptSegmentEntity entity = toEntity(segment);
        TranscriptSegmentEntity saved = repository.save(entity);
        return toDomain(saved);
    }

    @Override
    public List<TranscriptSegment> findByTenantIdAndSessionIdOrderByStartTimeAsc(TenantId tenantId, UUID sessionId) {
        return repository.findByTenantIdAndSessionIdOrderByStartTimeAsc(tenantId.value(), sessionId)
                .stream()
                .map(this::toDomain)
                .collect(Collectors.toList());
    }

    private TranscriptSegmentEntity toEntity(TranscriptSegment domain) {
        return new TranscriptSegmentEntity(
                domain.getId(),
                domain.getTenantId().value(),
                domain.getSessionId(),
                domain.getSpeaker(),
                domain.getText(),
                domain.getStartTime(),
                domain.getEndTime(),
                domain.getConfidence(),
                domain.getCreatedAt()
        );
    }

    private TranscriptSegment toDomain(TranscriptSegmentEntity entity) {
        return new TranscriptSegment(
                entity.getId(),
                new TenantId(entity.getTenantId()),
                entity.getSessionId(),
                entity.getSpeaker(),
                entity.getText(),
                entity.getStartTime(),
                entity.getEndTime(),
                entity.getConfidence(),
                entity.getCreatedAt()
        );
    }
}
