package com.cx.transcript.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface JpaTranscriptSegmentRepository extends JpaRepository<TranscriptSegmentEntity, UUID> {
    List<TranscriptSegmentEntity> findByTenantIdAndSessionIdOrderByStartTimeAsc(UUID tenantId, UUID sessionId);
}
