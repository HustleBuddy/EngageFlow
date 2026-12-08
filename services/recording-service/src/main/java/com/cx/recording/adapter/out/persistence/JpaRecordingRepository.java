package com.cx.recording.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface JpaRecordingRepository extends JpaRepository<RecordingEntity, UUID> {
    Optional<RecordingEntity> findByTenantIdAndSessionId(UUID tenantId, UUID sessionId);
}
