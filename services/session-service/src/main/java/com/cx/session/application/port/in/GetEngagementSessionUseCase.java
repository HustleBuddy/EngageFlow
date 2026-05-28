package com.cx.session.application.port.in;

import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.SessionId;
import com.cx.shared.kernel.TenantId;

public interface GetEngagementSessionUseCase {
    EngagementSession getSession(TenantId tenantId, SessionId id);
}
