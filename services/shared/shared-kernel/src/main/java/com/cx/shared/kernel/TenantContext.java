package com.cx.shared.kernel;

import java.util.Optional;

public final class TenantContext {
    private static final ThreadLocal<TenantId> CONTEXT = new ThreadLocal<>();

    private TenantContext() {}

    public static void setTenantId(TenantId tenantId) {
        CONTEXT.set(tenantId);
    }

    public static Optional<TenantId> getTenantId() {
        return Optional.ofNullable(CONTEXT.get());
    }

    public static TenantId requireTenantId() {
        return getTenantId().orElseThrow(() -> 
            new IllegalStateException("Tenant context is not established on current execution thread"));
    }

    public static void clear() {
        CONTEXT.remove();
    }
}
