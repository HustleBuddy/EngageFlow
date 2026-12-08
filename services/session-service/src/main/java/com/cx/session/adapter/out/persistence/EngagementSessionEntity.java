package com.cx.session.adapter.out.persistence;

import com.cx.session.domain.EngagementSessionStatus;
import com.cx.session.domain.SessionType;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "engagement_sessions")
public class EngagementSessionEntity {

    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "customer_id", nullable = false)
    private UUID customerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "session_type", nullable = false)
    private SessionType sessionType;

    @Column(name = "room_id", nullable = false, unique = true)
    private String roomId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EngagementSessionStatus status;

    @Column(nullable = false)
    private String channel;

    @Column(name = "jitsi_room_name")
    private String jitsiRoomName;

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<EngagementSessionParticipantEntity> participants = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "created_by")
    private String createdBy;

    @Column(name = "updated_by")
    private String updatedBy;

    @Column(name = "correlation_id")
    private String correlationId;

    @Version
    private long version;

    // Helper methods for cascading child mappings
    public void addParticipantEntity(EngagementSessionParticipantEntity participant) {
        participants.add(participant);
        participant.setSession(this);
    }

    public void removeParticipantEntity(EngagementSessionParticipantEntity participant) {
        participants.remove(participant);
        participant.setSession(null);
    }

    // Standard Getters and Setters
    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }

    public UUID getCustomerId() { return customerId; }
    public void setCustomerId(UUID customerId) { this.customerId = customerId; }

    public SessionType getSessionType() { return sessionType; }
    public void setSessionType(SessionType sessionType) { this.sessionType = sessionType; }

    public String getRoomId() { return roomId; }
    public void setRoomId(String roomId) { this.roomId = roomId; }

    public EngagementSessionStatus getStatus() { return status; }
    public void setStatus(EngagementSessionStatus status) { this.status = status; }

    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }

    public String getJitsiRoomName() { return jitsiRoomName; }
    public void setJitsiRoomName(String jitsiRoomName) { this.jitsiRoomName = jitsiRoomName; }

    public List<EngagementSessionParticipantEntity> getParticipants() { return participants; }
    public void setParticipants(List<EngagementSessionParticipantEntity> participants) { this.participants = participants; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }

    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }

    public String getCorrelationId() { return correlationId; }
    public void setCorrelationId(String correlationId) { this.correlationId = correlationId; }

    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }
}
