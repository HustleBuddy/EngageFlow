package com.cx.session.application.usecase;

import com.cx.session.application.command.CreateCustomerSessionCommand;
import com.cx.session.application.port.in.CreateCustomerSessionUseCase;
import com.cx.session.application.port.out.EngagementSessionRepositoryPort;
import com.cx.session.application.port.out.IdempotencyPort;
import com.cx.session.application.port.out.SessionCachePort;
import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.SessionId;
import com.cx.shared.kernel.exception.ResourceNotFoundException;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;

public class CreateCustomerSessionService implements CreateCustomerSessionUseCase {
    private static final Logger log = LoggerFactory.getLogger(CreateCustomerSessionService.class);
    private static final String CORRELATION_ID_MDC = "correlationId";

    private final EngagementSessionRepositoryPort repositoryPort;
    private final SessionCachePort cachePort;
    private final IdempotencyPort idempotencyPort;

    public CreateCustomerSessionService(
            EngagementSessionRepositoryPort repositoryPort,
            SessionCachePort cachePort,
            IdempotencyPort idempotencyPort) {
        this.repositoryPort = repositoryPort;
        this.cachePort = cachePort;
        this.idempotencyPort = idempotencyPort;
    }

    @Override
    public EngagementSession createSession(CreateCustomerSessionCommand command) {
        log.info("Processing session creation request. Tenant: {}, Customer: {}, Key: {}", 
                command.tenantId(), command.customerId(), command.idempotencyKey());

        // 1. Idempotency Check
        Optional<UUID> existingSessionId = idempotencyPort.get(command.tenantId(), command.idempotencyKey());
        if (existingSessionId.isPresent()) {
            log.info("Duplicate request detected. Returning existing session: {} for tenant: {}", 
                    existingSessionId.get(), command.tenantId());
            
            SessionId sid = new SessionId(existingSessionId.get());
            // Try cache first, fallback to DB
            return cachePort.get(command.tenantId(), sid)
                    .orElseGet(() -> repositoryPort.findById(command.tenantId(), sid)
                            .orElseThrow(() -> new ResourceNotFoundException(
                                    "EngagementSession", sid.value().toString())));
        }

        // 2. Initialize new session
        SessionId sessionId = SessionId.generate();
        
        // Generate secure unique room ID and mapping name
        String tenantPrefix = command.tenantId().value().toString().substring(0, 8);
        String sessionPrefix = sessionId.value().toString().substring(0, 8);
        String uniqueRoomId = String.format("rm-%s-%s", tenantPrefix, sessionPrefix);
        String opaqueJitsiRoom = String.format("meet-%s-%s", tenantPrefix, sessionPrefix);

        String correlationId = MDC.get(CORRELATION_ID_MDC);
        if (correlationId == null) {
            correlationId = UUID.randomUUID().toString();
        }

        EngagementSession session = new EngagementSession(
                sessionId,
                command.tenantId(),
                command.customerId(),
                command.sessionType(),
                uniqueRoomId,
                command.channel(),
                "system", // Operator (or current user if authenticated)
                correlationId
        );
        session.assignJitsiRoom(opaqueJitsiRoom);

        // 3. Save to Persistent Store (PostgreSQL)
        EngagementSession savedSession = repositoryPort.save(session);

        // 4. Save to Cache Store (Redis)
        try {
            cachePort.put(savedSession);
        } catch (Exception e) {
            log.warn("Failed to write session {} to Redis cache: {}", savedSession.getId(), e.getMessage());
        }

        // 5. Store Idempotency Key association
        try {
            idempotencyPort.store(command.tenantId(), command.idempotencyKey(), savedSession.getId().value());
        } catch (Exception e) {
            log.warn("Failed to cache idempotency key for session {}: {}", savedSession.getId(), e.getMessage());
        }

        log.info("Successfully established engagement session: {} with room: {}", 
                savedSession.getId(), savedSession.getJitsiRoomName());

        return savedSession;
    }
}
