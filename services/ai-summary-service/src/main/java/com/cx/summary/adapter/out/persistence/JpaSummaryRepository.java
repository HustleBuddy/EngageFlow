package com.cx.summary.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface JpaSummaryRepository extends JpaRepository<SummaryEntity, UUID> {
    Optional<SummaryEntity> findByTenantIdAndSessionId(UUID tenantId, UUID sessionId);
}
