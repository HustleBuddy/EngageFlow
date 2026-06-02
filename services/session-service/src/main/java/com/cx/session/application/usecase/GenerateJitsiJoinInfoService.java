package com.cx.session.application.usecase;

import com.cx.session.application.command.GenerateJitsiJoinInfoCommand;
import com.cx.session.application.port.in.GenerateJitsiJoinInfoUseCase;
import com.cx.session.application.port.in.JitsiJoinInfoResponse;
import com.cx.session.application.port.out.EngagementSessionRepositoryPort;
import com.cx.session.application.port.out.SessionCachePort;
import com.cx.session.adapter.out.jitsi.JitsiJwtService;
import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.ParticipantRole;
import com.cx.shared.kernel.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import jakarta.persistence.OptimisticLockException;

/**
 * Service orchestrating Jitsi Meet credential generation.
 *
 * Implements strict tenant-isolation validation, handles auto-joining of participants,
 * and calls the cryptographic signing service to generate secure JWTs.
 * Integrates a programmatic retry strategy to gracefully recover from database
 * optimistic locking failures during concurrent joins.
 */
public class GenerateJitsiJoinInfoService implements GenerateJitsiJoinInfoUseCase {
    private static final Logger log = LoggerFactory.getLogger(GenerateJitsiJoinInfoService.class);

    private final EngagementSessionRepositoryPort repositoryPort;
    private final SessionCachePort cachePort;
    private final JitsiJwtService jitsiJwtService;
    private final TransactionTemplate transactionTemplate;

    public GenerateJitsiJoinInfoService(
            EngagementSessionRepositoryPort repositoryPort,
            SessionCachePort cachePort,
            JitsiJwtService jitsiJwtService,
            PlatformTransactionManager transactionManager) {
        this.repositoryPort = repositoryPort;
        this.cachePort = cachePort;
        this.jitsiJwtService = jitsiJwtService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public JitsiJoinInfoResponse generateJoinInfo(GenerateJitsiJoinInfoCommand command) {
        int maxRetries = 3;
        int attempt = 0;

        while (true) {
            attempt++;
            try {
                return executeInTransaction(command);
            } catch (ObjectOptimisticLockingFailureException | OptimisticLockException e) {
                if (attempt >= maxRetries) {
                    log.error("Optimistic locking failure in GenerateJitsiJoinInfo after {} attempts", maxRetries, e);
                    throw e;
                }
                log.warn("Optimistic lock failure during Jitsi join info generation (attempt {}/{}). Retrying...",
                        attempt, maxRetries);
                try {
                    // Small randomized backoff to sequence concurrent writes
                    Thread.sleep(50 + (long) (Math.random() * 50));
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
    }

    private JitsiJoinInfoResponse executeInTransaction(GenerateJitsiJoinInfoCommand command) {
        return transactionTemplate.execute(status -> {
            log.info("Generating Jitsi Join Info. Tenant: {}, Session: {}, Participant: {}, Role: {}",
                    command.tenantId(), command.sessionId(), command.participantId(), command.role());

            // 1. Fetch Session from DB with strong consistency
            EngagementSession session = repositoryPort.findById(command.tenantId(), command.sessionId())
                    .orElseThrow(() -> new ResourceNotFoundException("EngagementSession", command.sessionId().value().toString()));

            // 2. Register participant if not already present in the session (ensures audit trail and lifecycle transitions)
            boolean alreadyParticipant = session.getParticipants().stream()
                    .anyMatch(p -> p.getParticipantId().equals(command.participantId()) && p.getLeftAt() == null);
            
            if (!alreadyParticipant) {
                log.info("Auto-registering participant {} as {} in session {}",
                        command.participantId(), command.role(), session.getId());
                session.addParticipant(command.participantId(), command.role(), "jitsi-join-orchestrator");
                repositoryPort.save(session);
                
                // Sync cache
                try {
                    cachePort.put(session);
                } catch (Exception e) {
                    log.warn("Failed to update cache for session {} on jitsi join: {}", session.getId(), e.getMessage());
                    try {
                        cachePort.evict(command.tenantId(), command.sessionId());
                    } catch (Exception ex) {
                        // Ignore cache eviction failure
                    }
                }
            }

            // 3. Determine if participant gets Jitsi Moderator rights (Agents only)
            boolean isModerator = command.role() == ParticipantRole.AGENT;

            // 4. Cryptographically sign standard Jitsi token
            String email = command.role() == ParticipantRole.AGENT ? command.participantId().toString() + "@engageflow.com" : null;
            String jwt = jitsiJwtService.generateToken(
                    session.getJitsiRoomName(),
                    command.participantId().toString(),
                    command.displayName(),
                    email,
                    command.tenantId().value().toString(),
                    isModerator
            );

            log.info("Successfully generated Jitsi credentials for room {}", session.getJitsiRoomName());

            return new JitsiJoinInfoResponse(
                    jitsiJwtService.getDomain(),
                    session.getJitsiRoomName(),
                    jwt,
                    command.displayName(),
                    command.role().name()
            );
        });
    }
}
