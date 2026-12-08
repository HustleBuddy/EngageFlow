package com.cx.auth.adapter.out.cache;

import com.cx.auth.domain.port.out.TokenCachePort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;
import java.time.Duration;
import java.util.Set;
import java.util.UUID;

@Component
public class RedisTokenCacheAdapter implements TokenCachePort {
    private static final Logger log = LoggerFactory.getLogger(RedisTokenCacheAdapter.class);

    private final RedisTemplate<String, Object> redisTemplate;

    public RedisTokenCacheAdapter(RedisTemplate<String, Object> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    private String getRefreshTokenKey(UUID tenantId, String token) {
        return String.format("tenant:%s:auth:refresh-token:%s", tenantId, token);
    }

    private String getBlacklistKey(String token) {
        return String.format("auth:blacklist-token:%s", token);
    }

    private String getUserTokensPattern(UUID tenantId, UUID userId) {
        // Find keys pattern for this user
        return String.format("tenant:%s:auth:refresh-token:*", tenantId);
    }

    @Override
    public void blacklistToken(String token, Duration duration) {
        String key = getBlacklistKey(token);
        log.debug("Blacklisting token in Redis: {} for duration: {}", key, duration);
        if (duration.isNegative() || duration.isZero()) {
            // Default TTL if negative/expired
            redisTemplate.opsForValue().set(key, "revoked", Duration.ofMinutes(15));
        } else {
            redisTemplate.opsForValue().set(key, "revoked", duration);
        }
    }

    @Override
    public boolean isBlacklisted(String token) {
        String key = getBlacklistKey(token);
        Boolean hasKey = redisTemplate.hasKey(key);
        return hasKey != null && hasKey;
    }

    @Override
    public void cacheActiveToken(UUID tenantId, UUID userId, String token, Duration duration) {
        String key = getRefreshTokenKey(tenantId, token);
        log.debug("Caching active refresh token in Redis: {} for user: {} with TTL: {}", key, userId, duration);
        redisTemplate.opsForValue().set(key, userId.toString(), duration);
    }

    @Override
    public void invalidateUserTokens(UUID tenantId, UUID userId) {
        log.info("Invalidating all active refresh token keys in Redis for User ID: {} in Tenant ID: {}", userId, tenantId);
        String pattern = getUserTokensPattern(tenantId, userId);
        Set<String> keys = redisTemplate.keys(pattern);
        if (keys != null && !keys.isEmpty()) {
            for (String key : keys) {
                // Verify the key belongs to this user before deleting (since we format by token)
                Object cachedUserIdVal = redisTemplate.opsForValue().get(key);
                if (cachedUserIdVal != null && cachedUserIdVal.toString().equals(userId.toString())) {
                    redisTemplate.delete(key);
                    log.debug("Deleted Redis key: {}", key);
                }
            }
        }
    }

    @Override
    public boolean isActiveToken(UUID tenantId, UUID userId, String token) {
        String key = getRefreshTokenKey(tenantId, token);
        Object value = redisTemplate.opsForValue().get(key);
        return value != null && value.toString().equals(userId.toString());
    }
}
