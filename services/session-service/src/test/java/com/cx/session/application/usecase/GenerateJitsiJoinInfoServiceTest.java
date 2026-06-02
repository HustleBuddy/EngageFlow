package com.cx.session.application.usecase;

import com.cx.session.application.command.GenerateJitsiJoinInfoCommand;
import com.cx.session.application.port.in.JitsiJoinInfoResponse;
import com.cx.session.application.port.out.EngagementSessionRepositoryPort;
import com.cx.session.application.port.out.SessionCachePort;
import com.cx.session.adapter.out.jitsi.JitsiJwtService;
import com.cx.session.domain.*;
import com.cx.shared.kernel.TenantId;
import com.cx.shared.kernel.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;

class GenerateJitsiJoinInfoServiceTest {

    private EngagementSessionRepositoryPort repositoryPort;
    private SessionCachePort cachePort;
    private JitsiJwtService jitsiJwtService;
    private GenerateJitsiJoinInfoService generateJitsiJoinInfoService;

    private final TenantId tenantId = new TenantId(UUID.randomUUID());
    private final SessionId sessionId = SessionId.generate();
    private final UUID participantId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        repositoryPort = mock(EngagementSessionRepositoryPort.class);
        cachePort = mock(SessionCachePort.class);
        
        PlatformTransactionManager transactionManager = new PlatformTransactionManager() {
            @Override
            public TransactionStatus getTransaction(org.springframework.transaction.TransactionDefinition definition) {
                return new org.springframework.transaction.support.SimpleTransactionStatus();
            }

            @Override
            public void commit(TransactionStatus status) {}

            @Override
            public void rollback(TransactionStatus status) {}
        };
        
        // Instantiate real JitsiJwtService to bypass Byte Buddy class instrumentation issues in Java 25
        jitsiJwtService = new JitsiJwtService(
                "meet.engageflow.com",
                "test-app-id",
                "test-secret-key-must-be-very-long-for-hmac-sha-256"
        );
        
        generateJitsiJoinInfoService = new GenerateJitsiJoinInfoService(
                repositoryPort, cachePort, jitsiJwtService, transactionManager);
    }

    @Test
    void shouldRegisterNewParticipantAndReturnCredentials() {
        // Arrange
        EngagementSession session = new EngagementSession(
                sessionId,
                tenantId,
                UUID.randomUUID(),
                SessionType.VIDEO,
                "room-1",
                "WEB_WIDGET",
                "test-creator",
                "correlation-1"
        );
        session.assignJitsiRoom("meet-tenant-session");

        when(repositoryPort.findById(tenantId, sessionId)).thenReturn(Optional.of(session));
        when(repositoryPort.save(any(EngagementSession.class))).thenReturn(session);

        GenerateJitsiJoinInfoCommand command = new GenerateJitsiJoinInfoCommand(
                tenantId,
                sessionId,
                participantId,
                ParticipantRole.AGENT,
                "Sarah Agent"
        );

        // Act
        JitsiJoinInfoResponse response = generateJitsiJoinInfoService.generateJoinInfo(command);

        // Assert
        assertNotNull(response);
        assertEquals("meet.engageflow.com", response.domain());
        assertEquals("meet-tenant-session", response.roomName());
        assertNotNull(response.jwt()); // Verifies standard cryptographic signature is produced
        assertFalse(response.jwt().isBlank());
        assertEquals("Sarah Agent", response.displayName());
        assertEquals("AGENT", response.participantRole());

        // Verify participant auto-registered in the DB session and saved
        verify(repositoryPort).save(session);
        verify(cachePort).put(session);
        assertTrue(session.getParticipants().stream().anyMatch(p -> p.getParticipantId().equals(participantId)));
    }

    @Test
    void shouldNotRegisterIfAlreadyRegistered() {
        // Arrange
        EngagementSession session = new EngagementSession(
                sessionId,
                tenantId,
                UUID.randomUUID(),
                SessionType.VIDEO,
                "room-1",
                "WEB_WIDGET",
                "test-creator",
                "correlation-1"
        );
        session.assignJitsiRoom("meet-tenant-session");
        session.addParticipant(participantId, ParticipantRole.AGENT, "pre-registered");

        reset(repositoryPort); // Clear mock history
        when(repositoryPort.findById(tenantId, sessionId)).thenReturn(Optional.of(session));

        GenerateJitsiJoinInfoCommand command = new GenerateJitsiJoinInfoCommand(
                tenantId,
                sessionId,
                participantId,
                ParticipantRole.AGENT,
                "Sarah Agent"
        );

        // Act
        JitsiJoinInfoResponse response = generateJitsiJoinInfoService.generateJoinInfo(command);

        // Assert
        assertNotNull(response);
        assertNotNull(response.jwt());
        verify(repositoryPort, never()).save(any(EngagementSession.class));
        verify(cachePort, never()).put(any(EngagementSession.class));
    }

    @Test
    void shouldThrowExceptionIfSessionNotFound() {
        // Arrange
        when(repositoryPort.findById(tenantId, sessionId)).thenReturn(Optional.empty());

        GenerateJitsiJoinInfoCommand command = new GenerateJitsiJoinInfoCommand(
                tenantId,
                sessionId,
                participantId,
                ParticipantRole.AGENT,
                "Sarah Agent"
        );

        // Act & Assert
        assertThrows(ResourceNotFoundException.class, () -> generateJitsiJoinInfoService.generateJoinInfo(command));
    }

    @Test
    void shouldRetryOnOptimisticLockingFailureAndSucceed() {
        // Arrange
        EngagementSession session1 = new EngagementSession(
                sessionId,
                tenantId,
                UUID.randomUUID(),
                SessionType.VIDEO,
                "room-1",
                "WEB_WIDGET",
                "test-creator",
                "correlation-1"
        );
        session1.assignJitsiRoom("meet-tenant-session");

        EngagementSession session2 = new EngagementSession(
                sessionId,
                tenantId,
                UUID.randomUUID(),
                SessionType.VIDEO,
                "room-1",
                "WEB_WIDGET",
                "test-creator",
                "correlation-1"
        );
        session2.assignJitsiRoom("meet-tenant-session");
        session2.addParticipant(participantId, ParticipantRole.AGENT, "pre-registered");

        // Mock findById to return session1 first, then session2
        when(repositoryPort.findById(tenantId, sessionId))
                .thenReturn(Optional.of(session1))
                .thenReturn(Optional.of(session2));

        // Mock save to throw optimistic locking exception the first time
        when(repositoryPort.save(any(EngagementSession.class)))
                .thenThrow(new org.springframework.orm.ObjectOptimisticLockingFailureException(EngagementSession.class, sessionId.value()))
                .thenReturn(session2);

        GenerateJitsiJoinInfoCommand command = new GenerateJitsiJoinInfoCommand(
                tenantId,
                sessionId,
                participantId,
                ParticipantRole.AGENT,
                "Sarah Agent"
        );

        // Act
        JitsiJoinInfoResponse response = generateJitsiJoinInfoService.generateJoinInfo(command);

        // Assert
        assertNotNull(response);
        assertEquals("meet-tenant-session", response.roomName());
        
        // Verify findById called twice (first attempt and retry attempt)
        verify(repositoryPort, times(2)).findById(tenantId, sessionId);
        // Verify save called only once (on the first attempt which failed)
        verify(repositoryPort, times(1)).save(any(EngagementSession.class));
    }
}
