package com.cx.session.application.port.out;

import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.SessionId;
import com.cx.shared.kernel.TenantId;
import java.util.Optional;

public interface SessionCachePort {
    void put(EngagementSession session);
    Optional<EngagementSession> get(TenantId tenantId, SessionId id);
    void evict(TenantId tenantId, SessionId id);
}
