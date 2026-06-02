package com.cx.recording.domain;

import com.cx.shared.kernel.TenantId;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class Recording {
    private final RecordingId id;
    private final TenantId tenantId;
    private final UUID sessionId;
    private String recordingUrl;
    private int duration;
    private RecordingStatus status;
    private final Instant createdAt;
    private Instant updatedAt;

    public Recording(RecordingId id, TenantId tenantId, UUID sessionId, String recordingUrl, int duration, RecordingStatus status, Instant createdAt, Instant updatedAt) {
        this.id = Objects.requireNonNull(id, "Recording ID cannot be null");
        this.tenantId = Objects.requireNonNull(tenantId, "Tenant ID cannot be null");
        this.sessionId = Objects.requireNonNull(sessionId, "Session ID cannot be null");
        this.recordingUrl = recordingUrl;
        this.duration = duration;
        this.status = Objects.requireNonNull(status, "Status cannot be null");
        this.createdAt = Objects.requireNonNull(createdAt, "CreatedAt timestamp cannot be null");
        this.updatedAt = Objects.requireNonNull(updatedAt, "UpdatedAt timestamp cannot be null");
    }

    public static Recording createNew(TenantId tenantId, UUID sessionId) {
        Instant now = Instant.now();
        return new Recording(
                RecordingId.generate(),
                tenantId,
                sessionId,
                null,
                0,
                RecordingStatus.STARTING,
                now,
                now
        );
    }

    public void transitionToRecording() {
        if (this.status != RecordingStatus.STARTING) {
            throw new IllegalStateException("Can only transition to RECORDING from STARTING status. Current status: " + this.status);
        }
        this.status = RecordingStatus.RECORDING;
        this.updatedAt = Instant.now();
    }

    public void complete(String recordingUrl, int duration) {
        if (this.status != RecordingStatus.RECORDING && this.status != RecordingStatus.STARTING) {
            throw new IllegalStateException("Can only complete recording from RECORDING or STARTING status. Current status: " + this.status);
        }
        if (duration < 0) {
            throw new IllegalArgumentException("Duration cannot be negative");
        }
        this.recordingUrl = Objects.requireNonNull(recordingUrl, "Recording URL cannot be null on completion");
        this.duration = duration;
        this.status = RecordingStatus.COMPLETED;
        this.updatedAt = Instant.now();
    }

    public void fail() {
        this.status = RecordingStatus.FAILED;
        this.updatedAt = Instant.now();
    }

    public RecordingId getId() {
        return id;
    }

    public TenantId getTenantId() {
        return tenantId;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public String getRecordingUrl() {
        return recordingUrl;
    }

    public int getDuration() {
        return duration;
    }

    public RecordingStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
