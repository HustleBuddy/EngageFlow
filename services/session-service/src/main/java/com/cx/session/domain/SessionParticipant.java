package com.cx.session.domain;

import com.cx.shared.kernel.TenantId;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class SessionParticipant {
    private final UUID id;
    private final TenantId tenantId;
    private final UUID participantId;
    private final ParticipantRole role;
    private final Instant joinedAt;
    private Instant leftAt;

    public SessionParticipant(UUID id, TenantId tenantId, UUID participantId, ParticipantRole role) {
        this.id = Objects.requireNonNull(id);
        this.tenantId = Objects.requireNonNull(tenantId);
        this.participantId = Objects.requireNonNull(participantId);
        this.role = Objects.requireNonNull(role);
        this.joinedAt = Instant.now();
    }

    // Reconstitution constructor
    public SessionParticipant(UUID id, TenantId tenantId, UUID participantId, ParticipantRole role, 
                              Instant joinedAt, Instant leftAt) {
        this.id = id;
        this.tenantId = tenantId;
        this.participantId = participantId;
        this.role = role;
        this.joinedAt = joinedAt;
        this.leftAt = leftAt;
    }

    public void leave() {
        if (this.leftAt != null) {
            throw new IllegalStateException("Participant " + participantId + " has already left the session");
        }
        this.leftAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public TenantId getTenantId() {
        return tenantId;
    }

    public UUID getParticipantId() {
        return participantId;
    }

    public ParticipantRole getRole() {
        return role;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }

    public Instant getLeftAt() {
        return leftAt;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        SessionParticipant that = (SessionParticipant) o;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
