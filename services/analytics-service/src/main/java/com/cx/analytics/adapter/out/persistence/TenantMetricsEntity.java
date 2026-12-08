package com.cx.analytics.adapter.out.persistence;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "analytics_metrics")
public class TenantMetricsEntity {
    @Id
    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "total_sessions", nullable = false)
    private long totalSessions;

    @Column(name = "completed_sessions", nullable = false)
    private long completedSessions;

    @Column(name = "total_duration", nullable = false)
    private long totalDuration;

    @Column(name = "recording_success_count", nullable = false)
    private long recordingSuccessCount;

    @Column(name = "transcript_coverage_count", nullable = false)
    private long transcriptCoverageCount;

    @Column(name = "summary_generation_count", nullable = false)
    private long summaryGenerationCount;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public TenantMetricsEntity() {}

    public TenantMetricsEntity(UUID tenantId, long totalSessions, long completedSessions, long totalDuration,
                               long recordingSuccessCount, long transcriptCoverageCount, long summaryGenerationCount,
                               Instant updatedAt) {
        this.tenantId = tenantId;
        this.totalSessions = totalSessions;
        this.completedSessions = completedSessions;
        this.totalDuration = totalDuration;
        this.recordingSuccessCount = recordingSuccessCount;
        this.transcriptCoverageCount = transcriptCoverageCount;
        this.summaryGenerationCount = summaryGenerationCount;
        this.updatedAt = updatedAt;
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public void setTenantId(UUID tenantId) {
        this.tenantId = tenantId;
    }

    public long getTotalSessions() {
        return totalSessions;
    }

    public void setTotalSessions(long totalSessions) {
        this.totalSessions = totalSessions;
    }

    public long getCompletedSessions() {
        return completedSessions;
    }

    public void setCompletedSessions(long completedSessions) {
        this.completedSessions = completedSessions;
    }

    public long getTotalDuration() {
        return totalDuration;
    }

    public void setTotalDuration(long totalDuration) {
        this.totalDuration = totalDuration;
    }

    public long getRecordingSuccessCount() {
        return recordingSuccessCount;
    }

    public void setRecordingSuccessCount(long recordingSuccessCount) {
        this.recordingSuccessCount = recordingSuccessCount;
    }

    public long getTranscriptCoverageCount() {
        return transcriptCoverageCount;
    }

    public void setTranscriptCoverageCount(long transcriptCoverageCount) {
        this.transcriptCoverageCount = transcriptCoverageCount;
    }

    public long getSummaryGenerationCount() {
        return summaryGenerationCount;
    }

    public void setSummaryGenerationCount(long summaryGenerationCount) {
        this.summaryGenerationCount = summaryGenerationCount;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
