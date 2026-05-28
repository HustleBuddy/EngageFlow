package com.cx.session.application.usecase;

import com.cx.session.application.port.in.GetEngagementSessionUseCase;
import com.cx.session.application.port.out.EngagementSessionRepositoryPort;
import com.cx.session.application.port.out.SessionCachePort;
import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.SessionId;
import com.cx.shared.kernel.TenantId;
import com.cx.shared.kernel.exception.ResourceNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class GetEngagementSessionService implements GetEngagementSessionUseCase {
    private static final Logger log = LoggerFactory.getLogger(GetEngagementSessionService.class);

    private final EngagementSessionRepositoryPort repositoryPort;
    private final SessionCachePort cachePort;

    public GetEngagementSessionService(EngagementSessionRepositoryPort repositoryPort, SessionCachePort cachePort) {
        this.repositoryPort = repositoryPort;
        this.cachePort = cachePort;
    }

    @Override
    public EngagementSession getSession(TenantId tenantId, SessionId id) {
        log.debug("Retrieving session: {} for tenant: {}", id, tenantId);

        // Read-aside Caching
        return cachePort.get(tenantId, id)
                .map(session -> {
                    log.debug("Cache hit for session: {}", id);
                    return session;
                })
                .orElseGet(() -> {
                    log.debug("Cache miss for session: {}. Querying database.", id);
                    EngagementSession dbSession = repositoryPort.findById(tenantId, id)
                            .orElseThrow(() -> new ResourceNotFoundException("EngagementSession", id.value().toString()));
                    
                    // Backfill cache
                    try {
                        cachePort.put(dbSession);
                    } catch (Exception e) {
                        log.warn("Failed to backfill session {} into Redis cache: {}", id, e.getMessage());
                    }
                    
                    return dbSession;
                });
    }
}
