package com.cx.analytics.application.port.out;

import com.cx.analytics.domain.TenantMetrics;
import com.cx.shared.kernel.TenantId;
import java.util.Optional;

public interface MetricsRepositoryPort {
    Optional<TenantMetrics> findByTenantId(TenantId tenantId);
    TenantMetrics save(TenantMetrics metrics);
}
