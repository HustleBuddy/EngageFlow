package com.cx.auth.domain.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class RefreshToken {
    private final UUID id;
    private final UUID tenantId;
    private final UUID userId;
    private final String token;
    private final Instant expiryDate;
    private boolean revoked;
    private String replacedByToken;
    private final Instant createdAt;

    public RefreshToken(UUID id, UUID tenantId, UUID userId, String token, Instant expiryDate) {
        this.id = Objects.requireNonNull(id, "Token ID cannot be null");
        this.tenantId = Objects.requireNonNull(tenantId, "Tenant ID cannot be null");
        this.userId = Objects.requireNonNull(userId, "User ID cannot be null");
        this.token = Objects.requireNonNull(token, "Token string cannot be null");
        this.expiryDate = Objects.requireNonNull(expiryDate, "Expiry date cannot be null");
        this.revoked = false;
        this.replacedByToken = null;
        this.createdAt = Instant.now();
    }

    public RefreshToken(UUID id, UUID tenantId, UUID userId, String token, Instant expiryDate,
                        boolean revoked, String replacedByToken, Instant createdAt) {
        this.id = id;
        this.tenantId = tenantId;
        this.userId = userId;
        this.token = token;
        this.expiryDate = expiryDate;
        this.revoked = revoked;
        this.replacedByToken = replacedByToken;
        this.createdAt = createdAt;
    }

    public boolean isExpired() {
        return Instant.now().isAfter(this.expiryDate);
    }

    public boolean isRevoked() {
        return this.revoked;
    }

    public void revoke(String replacementToken) {
        this.revoked = true;
        this.replacedByToken = replacementToken;
    }

    public UUID getId() {
        return id;
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getToken() {
        return token;
    }

    public Instant getExpiryDate() {
        return expiryDate;
    }

    public String getReplacedByToken() {
        return replacedByToken;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
