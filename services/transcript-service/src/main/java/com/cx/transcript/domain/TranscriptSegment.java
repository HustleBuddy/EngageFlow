package com.cx.transcript.domain;

import com.cx.shared.kernel.TenantId;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class TranscriptSegment {
    private final UUID id;
    private final TenantId tenantId;
    private final UUID sessionId;
    private final SpeakerType speaker;
    private final String text;
    private final double startTime; // in seconds/milliseconds since call started
    private final double endTime;   // in seconds/milliseconds since call started
    private final double confidence; // from 0.0 to 1.0
    private final Instant createdAt;

    public TranscriptSegment(UUID id, TenantId tenantId, UUID sessionId, SpeakerType speaker, String text, double startTime, double endTime, double confidence, Instant createdAt) {
        this.id = Objects.requireNonNull(id, "Segment ID cannot be null");
        this.tenantId = Objects.requireNonNull(tenantId, "Tenant ID cannot be null");
        this.sessionId = Objects.requireNonNull(sessionId, "Session ID cannot be null");
        this.speaker = Objects.requireNonNull(speaker, "Speaker cannot be null");
        
        Objects.requireNonNull(text, "Text content cannot be null");
        if (text.isBlank()) {
            throw new IllegalArgumentException("Text content cannot be empty or blank");
        }
        this.text = text;

        if (startTime < 0) {
            throw new IllegalArgumentException("Start time cannot be negative");
        }
        if (endTime < startTime) {
            throw new IllegalArgumentException("End time must be greater than or equal to start time");
        }
        this.startTime = startTime;
        this.endTime = endTime;

        if (confidence < 0.0 || confidence > 1.0) {
            throw new IllegalArgumentException("Confidence score must be between 0.0 and 1.0. Current: " + confidence);
        }
        this.confidence = confidence;
        this.createdAt = Objects.requireNonNull(createdAt, "CreatedAt timestamp cannot be null");
    }

    public static TranscriptSegment createNew(TenantId tenantId, UUID sessionId, SpeakerType speaker, String text, double startTime, double endTime, double confidence) {
        return new TranscriptSegment(
                UUID.randomUUID(),
                tenantId,
                sessionId,
                speaker,
                text,
                startTime,
                endTime,
                confidence,
                Instant.now()
        );
    }

    public UUID getId() {
        return id;
    }

    public TenantId getTenantId() {
        return tenantId;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public SpeakerType getSpeaker() {
        return speaker;
    }

    public String getText() {
        return text;
    }

    public double getStartTime() {
        return startTime;
    }

    public double getEndTime() {
        return endTime;
    }

    public double getConfidence() {
        return confidence;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
