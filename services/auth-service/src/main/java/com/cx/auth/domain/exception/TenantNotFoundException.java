package com.cx.auth.domain.exception;

import com.cx.shared.kernel.exception.ResourceNotFoundException;
import java.util.UUID;

public class TenantNotFoundException extends ResourceNotFoundException {
    public TenantNotFoundException(UUID tenantId) {
        super("Tenant", tenantId.toString());
    }
}
