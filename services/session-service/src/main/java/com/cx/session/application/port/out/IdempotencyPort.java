package com.cx.session.application.port.out;

import com.cx.shared.kernel.TenantId;
import java.util.Optional;
import java.util.UUID;

public interface IdempotencyPort {
    Optional<UUID> get(TenantId tenantId, String key);
    void store(TenantId tenantId, String key, UUID sessionId);
}
