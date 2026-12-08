package com.cx.session.application.port.out;

import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.SessionId;
import com.cx.shared.kernel.TenantId;
import java.util.Optional;

public interface EngagementSessionRepositoryPort {
    EngagementSession save(EngagementSession session);
    Optional<EngagementSession> findById(TenantId tenantId, SessionId id);
}
