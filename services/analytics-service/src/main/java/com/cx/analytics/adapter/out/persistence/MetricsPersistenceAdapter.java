package com.cx.analytics.adapter.out.persistence;

import com.cx.analytics.application.port.out.MetricsRepositoryPort;
import com.cx.analytics.domain.TenantMetrics;
import com.cx.shared.kernel.TenantId;
import org.springframework.stereotype.Component;
import java.util.Optional;

@Component
public class MetricsPersistenceAdapter implements MetricsRepositoryPort {
    private final JpaTenantMetricsRepository repository;

    public MetricsPersistenceAdapter(JpaTenantMetricsRepository repository) {
        this.repository = repository;
    }

    @Override
    public Optional<TenantMetrics> findByTenantId(TenantId tenantId) {
        return repository.findById(tenantId.value())
                .map(this::toDomain);
    }

    @Override
    public TenantMetrics save(TenantMetrics metrics) {
        TenantMetricsEntity entity = toEntity(metrics);
        TenantMetricsEntity saved = repository.save(entity);
        return toDomain(saved);
    }

    private TenantMetricsEntity toEntity(TenantMetrics domain) {
        return new TenantMetricsEntity(
                domain.getTenantId().value(),
                domain.getTotalSessions(),
                domain.getCompletedSessions(),
                domain.getTotalDuration(),
                domain.getRecordingSuccessCount(),
                domain.getTranscriptCoverageCount(),
                domain.getSummaryGenerationCount(),
                domain.getUpdatedAt()
        );
    }

    private TenantMetrics toDomain(TenantMetricsEntity entity) {
        return new TenantMetrics(
                new TenantId(entity.getTenantId()),
                entity.getTotalSessions(),
                entity.getCompletedSessions(),
                entity.getTotalDuration(),
                entity.getRecordingSuccessCount(),
                entity.getTranscriptCoverageCount(),
                entity.getSummaryGenerationCount(),
                entity.getUpdatedAt()
        );
    }
}
