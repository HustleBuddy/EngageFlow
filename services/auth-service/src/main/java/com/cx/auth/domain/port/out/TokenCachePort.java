package com.cx.auth.domain.port.out;

import java.time.Duration;
import java.util.UUID;

public interface TokenCachePort {
    void blacklistToken(String token, Duration duration);
    boolean isBlacklisted(String token);
    void cacheActiveToken(UUID tenantId, UUID userId, String token, Duration duration);
    void invalidateUserTokens(UUID tenantId, UUID userId);
    boolean isActiveToken(UUID tenantId, UUID userId, String token);
}
