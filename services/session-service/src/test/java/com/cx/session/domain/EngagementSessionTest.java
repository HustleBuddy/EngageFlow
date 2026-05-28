package com.cx.session.domain;

import com.cx.shared.kernel.TenantId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class EngagementSessionTest {

    @Test
    void shouldCreateSessionWithCreatedStatus() {
        SessionId id = SessionId.generate();
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID customerId = UUID.randomUUID();
        
        EngagementSession session = new EngagementSession(
                id,
                tenantId,
                customerId,
                SessionType.VIDEO,
                "room-123",
                "WEB",
                "admin",
                "corr-123"
        );

        assertEquals(id, session.getId());
        assertEquals(tenantId, session.getTenantId());
        assertEquals(customerId, session.getCustomerId());
        assertEquals(SessionType.VIDEO, session.getSessionType());
        assertEquals("room-123", session.getRoomId());
        assertEquals(EngagementSessionStatus.CREATED, session.getStatus());
        assertTrue(session.getParticipants().isEmpty());
    }

    @Test
    void shouldTransitionStatusWhenCustomerJoins() {
        EngagementSession session = createBaseSession();
        UUID customerId = session.getCustomerId();

        session.addParticipant(customerId, ParticipantRole.CUSTOMER, "customer-user");

        assertEquals(EngagementSessionStatus.WAITING, session.getStatus());
        assertEquals(1, session.getParticipants().size());
        assertEquals(ParticipantRole.CUSTOMER, session.getParticipants().getFirst().getRole());
    }

    @Test
    void shouldTransitionToActiveWhenAgentJoinsWaitingSession() {
        EngagementSession session = createBaseSession();
        
        // Customer joins -> WAITING
        session.addParticipant(session.getCustomerId(), ParticipantRole.CUSTOMER, "customer-user");
        
        // Agent joins -> ACTIVE
        UUID agentId = UUID.randomUUID();
        session.addParticipant(agentId, ParticipantRole.AGENT, "agent-user");

        assertEquals(EngagementSessionStatus.ACTIVE, session.getStatus());
        assertEquals(2, session.getParticipants().size());
    }

    @Test
    void shouldAllowAgentToJoinDirectlySkippingWaiting() {
        EngagementSession session = createBaseSession();

        // Agent joins directly on CREATED session
        UUID agentId = UUID.randomUUID();
        session.addParticipant(agentId, ParticipantRole.AGENT, "agent-user");

        assertEquals(EngagementSessionStatus.ACTIVE, session.getStatus());
        assertEquals(1, session.getParticipants().size());
    }

    @Test
    void shouldFailStatusTransitionFromFinalStates() {
        EngagementSession session = createBaseSession();
        session.transitionTo(EngagementSessionStatus.COMPLETED, "admin");

        assertThrows(IllegalStateException.class, () -> 
                session.transitionTo(EngagementSessionStatus.ACTIVE, "admin")
        );
    }

    @Test
    void shouldTrackParticipantLeftTimestamps() {
        EngagementSession session = createBaseSession();
        UUID customerId = session.getCustomerId();

        session.addParticipant(customerId, ParticipantRole.CUSTOMER, "customer-user");
        assertNull(session.getParticipants().getFirst().getLeftAt());

        session.removeParticipant(customerId, "customer-user");
        assertNotNull(session.getParticipants().getFirst().getLeftAt());
    }

    private EngagementSession createBaseSession() {
        return new EngagementSession(
                SessionId.generate(),
                new TenantId(UUID.randomUUID()),
                UUID.randomUUID(),
                SessionType.VIDEO,
                "room-123",
                "WEB",
                "system",
                "corr-123"
        );
    }
}
