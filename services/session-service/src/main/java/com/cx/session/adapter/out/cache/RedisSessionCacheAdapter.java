package com.cx.session.adapter.out.cache;

import com.cx.session.application.port.out.SessionCachePort;
import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.SessionId;
import com.cx.shared.kernel.TenantId;
import java.time.Duration;
import java.util.Optional;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

@Component
public class RedisSessionCacheAdapter implements SessionCachePort {

    private static final String KEY_PATTERN = "tenant:%s:session:%s";
    private static final Duration TTL = Duration.ofMinutes(30);

    private final RedisTemplate<String, Object> redisTemplate;

    public RedisSessionCacheAdapter(RedisTemplate<String, Object> redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    @Override
    public void put(EngagementSession session) {
        String key = buildKey(session.getTenantId(), session.getId());
        redisTemplate.opsForValue().set(key, session, TTL);
    }

    @Override
    public Optional<EngagementSession> get(TenantId tenantId, SessionId id) {
        String key = buildKey(tenantId, id);
        Object cached = redisTemplate.opsForValue().get(key);
        if (cached instanceof EngagementSession session) {
            return Optional.of(session);
        }
        return Optional.empty();
    }

    @Override
    public void evict(TenantId tenantId, SessionId id) {
        String key = buildKey(tenantId, id);
        redisTemplate.delete(key);
    }

    private String buildKey(TenantId tenantId, SessionId id) {
        return String.format(KEY_PATTERN, tenantId.value(), id.value());
    }
}
