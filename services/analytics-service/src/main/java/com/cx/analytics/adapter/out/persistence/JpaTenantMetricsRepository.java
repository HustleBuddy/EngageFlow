package com.cx.analytics.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface JpaTenantMetricsRepository extends JpaRepository<TenantMetricsEntity, UUID> {
}
