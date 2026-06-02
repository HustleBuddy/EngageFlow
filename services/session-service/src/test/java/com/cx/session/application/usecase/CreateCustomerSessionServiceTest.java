package com.cx.session.application.usecase;

import com.cx.session.application.command.CreateCustomerSessionCommand;
import com.cx.session.application.port.out.EngagementSessionRepositoryPort;
import com.cx.session.application.port.out.IdempotencyPort;
import com.cx.session.application.port.out.SessionCachePort;
import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.SessionId;
import com.cx.session.domain.SessionType;
import com.cx.shared.kernel.TenantId;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class CreateCustomerSessionServiceTest {

    private EngagementSessionRepositoryPort repositoryPort;
    private SessionCachePort cachePort;
    private IdempotencyPort idempotencyPort;
    private org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate;
    private CreateCustomerSessionService service;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() {
        repositoryPort = mock(EngagementSessionRepositoryPort.class);
        cachePort = mock(SessionCachePort.class);
        idempotencyPort = mock(IdempotencyPort.class);
        kafkaTemplate = mock(org.springframework.kafka.core.KafkaOperations.class);
        service = new CreateCustomerSessionService(repositoryPort, cachePort, idempotencyPort, kafkaTemplate);
    }

    @Test
    void shouldCreateSessionAndStoreCacheWhenIdempotencyMisses() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID customerId = UUID.randomUUID();
        CreateCustomerSessionCommand command = new CreateCustomerSessionCommand(
                tenantId,
                customerId,
                SessionType.VIDEO,
                "WEB",
                "idem-123"
        );

        // Mock idempotency key miss
        when(idempotencyPort.get(any(), anyString())).thenReturn(Optional.empty());

        // Mock repository save
        when(repositoryPort.save(any(EngagementSession.class))).thenAnswer(invocation -> invocation.getArgument(0));

        EngagementSession created = service.createSession(command);

        assertNotNull(created);
        assertEquals(tenantId, created.getTenantId());
        assertEquals(customerId, created.getCustomerId());
        assertEquals(SessionType.VIDEO, created.getSessionType());
        
        // Verify write-through caching and idempotency storage
        verify(repositoryPort, times(1)).save(any(EngagementSession.class));
        verify(cachePort, times(1)).put(any(EngagementSession.class));
        verify(idempotencyPort, times(1)).store(eq(tenantId), eq("idem-123"), eq(created.getId().value()));
    }

    @Test
    void shouldReturnCachedSessionWhenIdempotencyHits() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID customerId = UUID.randomUUID();
        UUID existingId = UUID.randomUUID();
        
        CreateCustomerSessionCommand command = new CreateCustomerSessionCommand(
                tenantId,
                customerId,
                SessionType.VIDEO,
                "WEB",
                "idem-123"
        );

        EngagementSession existingSession = new EngagementSession(
                new SessionId(existingId),
                tenantId,
                customerId,
                SessionType.VIDEO,
                "room-123",
                "WEB",
                "system",
                "corr-123"
        );

        // Mock idempotency key hit
        when(idempotencyPort.get(tenantId, "idem-123")).thenReturn(Optional.of(existingId));
        // Mock cache hit
        when(cachePort.get(tenantId, new SessionId(existingId))).thenReturn(Optional.of(existingSession));

        EngagementSession result = service.createSession(command);

        assertEquals(existingSession, result);
        verify(repositoryPort, never()).save(any());
        verify(cachePort, never()).put(any());
    }
}
