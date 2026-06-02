package com.cx.analytics.adapter.in.rest;

import com.cx.analytics.application.port.in.GetMetricsUseCase;
import com.cx.analytics.domain.TenantMetrics;
import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {
    private final GetMetricsUseCase getMetricsUseCase;

    public AnalyticsController(GetMetricsUseCase getMetricsUseCase) {
        this.getMetricsUseCase = getMetricsUseCase;
    }

    @GetMapping("/kpis")
    public ResponseEntity<MetricsResponseDto> getKpis() {
        TenantId tenantId = TenantContext.requireTenantId();
        TenantMetrics metrics = getMetricsUseCase.getMetricsForTenant(tenantId);
        return ResponseEntity.ok(toDto(metrics));
    }

    private MetricsResponseDto toDto(TenantMetrics metrics) {
        return new MetricsResponseDto(
                metrics.getTenantId().value(),
                metrics.getTotalSessions(),
                metrics.getCompletedSessions(),
                metrics.getTotalDuration(),
                metrics.getRecordingSuccessCount(),
                metrics.getTranscriptCoverageCount(),
                metrics.getSummaryGenerationCount(),
                metrics.getUpdatedAt()
        );
    }

    public record MetricsResponseDto(
            UUID tenantId,
            long totalSessions,
            long completedSessions,
            long totalDuration,
            long recordingSuccessCount,
            long transcriptCoverageCount,
            long summaryGenerationCount,
            Instant updatedAt
    ) {}
}
