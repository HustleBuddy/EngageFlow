package com.cx.session.application.usecase;

import com.cx.session.application.command.JoinSessionCommand;
import com.cx.session.application.port.in.JoinEngagementSessionUseCase;
import com.cx.session.application.port.out.EngagementSessionRepositoryPort;
import com.cx.session.application.port.out.SessionCachePort;
import com.cx.session.domain.EngagementSession;
import com.cx.shared.kernel.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.annotation.Transactional;

public class JoinEngagementSessionService implements JoinEngagementSessionUseCase {
    private static final Logger log = LoggerFactory.getLogger(JoinEngagementSessionService.class);

    private final EngagementSessionRepositoryPort repositoryPort;
    private final SessionCachePort cachePort;

    public JoinEngagementSessionService(EngagementSessionRepositoryPort repositoryPort, SessionCachePort cachePort) {
        this.repositoryPort = repositoryPort;
        this.cachePort = cachePort;
    }

    @Override
    @Transactional
    public EngagementSession joinSession(JoinSessionCommand command) {
        log.info("Processing participant join. Tenant: {}, Session: {}, Participant: {}, Role: {}",
                command.tenantId(), command.sessionId(), command.participantId(), command.role());

        // Fetch session (Prioritizing DB read inside transactional method for strong consistency)
        EngagementSession session = repositoryPort.findById(command.tenantId(), command.sessionId())
                .orElseThrow(() -> new ResourceNotFoundException("EngagementSession", command.sessionId().value().toString()));

        // Perform business domain operations (triggers state changes inside the model)
        session.addParticipant(command.participantId(), command.role(), command.operator());

        // Save updated aggregate
        EngagementSession savedSession = repositoryPort.save(session);

        // Update/Evict cache to keep it in sync
        try {
            cachePort.put(savedSession);
        } catch (Exception e) {
            log.warn("Failed to update cache for session {} on join: {}", session.getId(), e.getMessage());
            // Evict as a safe fallback on cache write errors
            try {
                cachePort.evict(command.tenantId(), command.sessionId());
            } catch (Exception ex) {
                // Ignore
            }
        }

        log.info("Participant {} joined successfully. Session {} transitioned to status: {}",
                command.participantId(), savedSession.getId(), savedSession.getStatus());

        return savedSession;
    }
}
