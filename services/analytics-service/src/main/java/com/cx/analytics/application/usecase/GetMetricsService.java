package com.cx.analytics.application.usecase;

import com.cx.analytics.application.port.in.GetMetricsUseCase;
import com.cx.analytics.application.port.out.MetricsRepositoryPort;
import com.cx.analytics.domain.TenantMetrics;
import com.cx.shared.kernel.TenantId;
import org.springframework.transaction.annotation.Transactional;

@Transactional(readOnly = true)
public class GetMetricsService implements GetMetricsUseCase {
    private final MetricsRepositoryPort repositoryPort;

    public GetMetricsService(MetricsRepositoryPort repositoryPort) {
        this.repositoryPort = repositoryPort;
    }

    @Override
    public TenantMetrics getMetricsForTenant(TenantId tenantId) {
        return repositoryPort.findByTenantId(tenantId)
                .orElseGet(() -> TenantMetrics.createNew(tenantId));
    }
}
