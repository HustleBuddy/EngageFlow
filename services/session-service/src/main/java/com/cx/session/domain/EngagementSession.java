package com.cx.session.domain;

import com.cx.shared.kernel.TenantId;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public class EngagementSession {
    private final SessionId id;
    private final TenantId tenantId;
    private final UUID customerId;
    private final SessionType sessionType;
    private final String roomId;
    private EngagementSessionStatus status;
    private final String channel;
    private String jitsiRoomName;
    private final List<SessionParticipant> participants;
    private final Instant createdAt;
    private Instant updatedAt;
    
    // Audit & Tracing fields
    private final String createdBy;
    private String updatedBy;
    private String correlationId;

    // Primary Creation Constructor
    public EngagementSession(SessionId id, TenantId tenantId, UUID customerId, SessionType sessionType, 
                             String roomId, String channel, String createdBy, String correlationId) {
        this.id = Objects.requireNonNull(id);
        this.tenantId = Objects.requireNonNull(tenantId);
        this.customerId = Objects.requireNonNull(customerId);
        this.sessionType = Objects.requireNonNull(sessionType);
        this.roomId = Objects.requireNonNull(roomId);
        this.status = EngagementSessionStatus.CREATED;
        this.channel = Objects.requireNonNull(channel);
        this.participants = new ArrayList<>();
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
        this.createdBy = createdBy;
        this.updatedBy = createdBy;
        this.correlationId = correlationId;
    }

    // Reconstitution Constructor
    public EngagementSession(SessionId id, TenantId tenantId, UUID customerId, SessionType sessionType,
                             String roomId, EngagementSessionStatus status, String channel, String jitsiRoomName,
                             List<SessionParticipant> participants, Instant createdAt, Instant updatedAt,
                             String createdBy, String updatedBy, String correlationId) {
        this.id = id;
        this.tenantId = tenantId;
        this.customerId = customerId;
        this.sessionType = sessionType;
        this.roomId = roomId;
        this.status = status;
        this.channel = channel;
        this.jitsiRoomName = jitsiRoomName;
        this.participants = new ArrayList<>(participants != null ? participants : Collections.emptyList());
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.createdBy = createdBy;
        this.updatedBy = updatedBy;
        this.correlationId = correlationId;
    }

    public void transitionTo(EngagementSessionStatus newStatus, String operator) {
        Objects.requireNonNull(newStatus);
        
        if (this.status == EngagementSessionStatus.COMPLETED || this.status == EngagementSessionStatus.FAILED) {
            throw new IllegalStateException("Cannot transition session " + id + " from final state " + this.status);
        }
        
        // Strict state machine validation
        if (newStatus == EngagementSessionStatus.ACTIVE && this.status == EngagementSessionStatus.CREATED) {
            // Customer can skip WAITING if agent joins directly, which is allowed.
        } else if (newStatus == EngagementSessionStatus.WAITING && this.status != EngagementSessionStatus.CREATED) {
            throw new IllegalStateException("Can only transition to WAITING from CREATED state");
        }

        this.status = newStatus;
        this.updatedBy = operator;
        this.updatedAt = Instant.now();
    }

    public void addParticipant(UUID participantId, ParticipantRole role, String operator) {
        Objects.requireNonNull(participantId);
        Objects.requireNonNull(role);

        // Check if participant already active in this session
        boolean exists = participants.stream()
                .anyMatch(p -> p.getParticipantId().equals(participantId) && p.getLeftAt() == null);
        if (exists) {
            return; // No-op if already joined and active
        }

        SessionParticipant participant = new SessionParticipant(
                UUID.randomUUID(),
                this.tenantId,
                participantId,
                role
        );
        this.participants.add(participant);
        this.updatedAt = Instant.now();
        this.updatedBy = operator;

        // Perform automatic state transition if applicable
        if (role == ParticipantRole.CUSTOMER && this.status == EngagementSessionStatus.CREATED) {
            transitionTo(EngagementSessionStatus.WAITING, operator);
        } else if ((role == ParticipantRole.AGENT || role == ParticipantRole.AI) && 
                   (this.status == EngagementSessionStatus.WAITING || this.status == EngagementSessionStatus.CREATED)) {
            transitionTo(EngagementSessionStatus.ACTIVE, operator);
        }
    }

    public void removeParticipant(UUID participantId, String operator) {
        Objects.requireNonNull(participantId);
        
        SessionParticipant activeParticipant = participants.stream()
                .filter(p -> p.getParticipantId().equals(participantId) && p.getLeftAt() == null)
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("No active participant found with ID: " + participantId));

        activeParticipant.leave();
        this.updatedAt = Instant.now();
        this.updatedBy = operator;
    }

    public void assignJitsiRoom(String roomName) {
        this.jitsiRoomName = Objects.requireNonNull(roomName);
        this.updatedAt = Instant.now();
    }

    // Getters
    public SessionId getId() { return id; }
    public TenantId getTenantId() { return tenantId; }
    public UUID getCustomerId() { return customerId; }
    public SessionType getSessionType() { return sessionType; }
    public String getRoomId() { return roomId; }
    public EngagementSessionStatus getStatus() { return status; }
    public String getChannel() { return channel; }
    public String getJitsiRoomName() { return jitsiRoomName; }
    public List<SessionParticipant> getParticipants() { return Collections.unmodifiableList(participants); }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public String getCreatedBy() { return createdBy; }
    public String getUpdatedBy() { return updatedBy; }
    public String getCorrelationId() { return correlationId; }
}
