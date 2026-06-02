package com.cx.analytics.domain;

import com.cx.shared.kernel.TenantId;
import java.time.Instant;
import java.util.Objects;

public class TenantMetrics {
    private final TenantId tenantId;
    private long totalSessions;
    private long completedSessions;
    private long totalDuration;
    private long recordingSuccessCount;
    private long transcriptCoverageCount;
    private long summaryGenerationCount;
    private Instant updatedAt;

    public TenantMetrics(TenantId tenantId, long totalSessions, long completedSessions, long totalDuration,
                         long recordingSuccessCount, long transcriptCoverageCount, long summaryGenerationCount,
                         Instant updatedAt) {
        this.tenantId = Objects.requireNonNull(tenantId, "Tenant ID cannot be null");
        this.totalSessions = validateNonNegative(totalSessions, "totalSessions");
        this.completedSessions = validateNonNegative(completedSessions, "completedSessions");
        this.totalDuration = validateNonNegative(totalDuration, "totalDuration");
        this.recordingSuccessCount = validateNonNegative(recordingSuccessCount, "recordingSuccessCount");
        this.transcriptCoverageCount = validateNonNegative(transcriptCoverageCount, "transcriptCoverageCount");
        this.summaryGenerationCount = validateNonNegative(summaryGenerationCount, "summaryGenerationCount");
        this.updatedAt = Objects.requireNonNull(updatedAt, "updatedAt cannot be null");
    }

    public static TenantMetrics createNew(TenantId tenantId) {
        return new TenantMetrics(
                tenantId,
                0L,
                0L,
                0L,
                0L,
                0L,
                0L,
                Instant.now()
        );
    }

    private static long validateNonNegative(long value, String name) {
        if (value < 0) {
            throw new IllegalArgumentException(name + " cannot be negative");
        }
        return value;
    }

    public TenantId getTenantId() {
        return tenantId;
    }

    public long getTotalSessions() {
        return totalSessions;
    }

    public long getCompletedSessions() {
        return completedSessions;
    }

    public long getTotalDuration() {
        return totalDuration;
    }

    public long getRecordingSuccessCount() {
        return recordingSuccessCount;
    }

    public long getTranscriptCoverageCount() {
        return transcriptCoverageCount;
    }

    public long getSummaryGenerationCount() {
        return summaryGenerationCount;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void incrementTotalSessions() {
        this.totalSessions++;
        this.updatedAt = Instant.now();
    }

    public void incrementCompletedSessions(long durationSeconds) {
        this.completedSessions++;
        this.totalDuration += validateNonNegative(durationSeconds, "durationSeconds");
        this.updatedAt = Instant.now();
    }

    public void incrementRecordingSuccess() {
        this.recordingSuccessCount++;
        this.updatedAt = Instant.now();
    }

    public void incrementTranscriptCoverage() {
        this.transcriptCoverageCount++;
        this.updatedAt = Instant.now();
    }

    public void incrementSummaryGeneration() {
        this.summaryGenerationCount++;
        this.updatedAt = Instant.now();
    }
}
