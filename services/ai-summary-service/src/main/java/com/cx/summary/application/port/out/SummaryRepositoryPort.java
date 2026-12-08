package com.cx.summary.application.port.out;

import com.cx.summary.domain.Summary;
import com.cx.shared.kernel.TenantId;
import java.util.Optional;
import java.util.UUID;

public interface SummaryRepositoryPort {
    Summary save(Summary summary);
    Optional<Summary> findByTenantIdAndSessionId(TenantId tenantId, UUID sessionId);
}
