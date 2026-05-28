package com.cx.shared.kernel;

import java.util.Objects;
import java.util.UUID;

public record TenantId(UUID value) {
    public TenantId {
        Objects.requireNonNull(value, "Tenant ID value cannot be null");
    }

    public static TenantId fromString(String uuidStr) {
        try {
            return new TenantId(UUID.fromString(uuidStr));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid tenant UUID format: " + uuidStr, e);
        }
    }

    @Override
    public String toString() {
        return value.toString();
    }
}
