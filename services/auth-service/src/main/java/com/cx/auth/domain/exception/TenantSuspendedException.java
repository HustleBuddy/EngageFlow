package com.cx.auth.domain.exception;

import com.cx.shared.kernel.exception.UnauthorizedException;
import java.util.UUID;

public class TenantSuspendedException extends UnauthorizedException {
    public TenantSuspendedException(UUID tenantId) {
        super(String.format("Tenant %s is suspended", tenantId));
    }
}
