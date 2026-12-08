package com.cx.session.adapter.out.cache;

import com.cx.session.application.port.out.IdempotencyPort;
import com.cx.shared.kernel.TenantId;
import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

@Component
public class RedisIdempotencyAdapter implements IdempotencyPort {

    private static final String IDEMPOTENCY_KEY_PATTERN = "tenant:%s:idempotency:create-session:%s";
    private static final Duration TTL = Duration.ofHours(24);

    private final RedisTemplate<String, Object> redisTemplate;

    public RedisIdempotencyAdapter(RedisTemplate<String, Object> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @Override
    public Optional<UUID> get(TenantId tenantId, String key) {
        String redisKey = buildKey(tenantId, key);
        Object cachedValue = redisTemplate.opsForValue().get(redisKey);
        if (cachedValue != null) {
            try {
                if (cachedValue instanceof UUID uuid) {
                    return Optional.of(uuid);
                } else if (cachedValue instanceof String str) {
                    return Optional.of(UUID.fromString(str));
                }
            } catch (Exception e) {
                // Return empty if parsing failed
            }
        }
        return Optional.empty();
    }

    @Override
    public void store(TenantId tenantId, String key, UUID sessionId) {
        String redisKey = buildKey(tenantId, key);
        redisTemplate.opsForValue().set(redisKey, sessionId.toString(), TTL);
    }

    private String buildKey(TenantId tenantId, String key) {
        return String.format(IDEMPOTENCY_KEY_PATTERN, tenantId.value(), key);
    }
}
