package com.cx.analytics.application.port.in;

import com.cx.analytics.domain.TenantMetrics;
import com.cx.shared.kernel.TenantId;

public interface GetMetricsUseCase {
    TenantMetrics getMetricsForTenant(TenantId tenantId);
}
