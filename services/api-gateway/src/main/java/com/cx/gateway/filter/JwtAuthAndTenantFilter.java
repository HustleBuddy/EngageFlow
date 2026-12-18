package com.cx.gateway.filter;

import com.cx.shared.kernel.exception.UnauthorizedException;
import com.cx.shared.security.JwtTokenProvider;
import io.jsonwebtoken.Claims;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class JwtAuthAndTenantFilter implements GlobalFilter, Ordered {

    public static final String TENANT_ID_HEADER = "X-Tenant-Id";
    public static final String USER_ID_HEADER = "X-User-Id";
    public static final String ROLES_HEADER = "X-User-Roles";
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtTokenProvider jwtTokenProvider;
    private final List<String> whitelist;
    private final AntPathMatcher pathMatcher = new AntPathMatcher();

    public JwtAuthAndTenantFilter(
            JwtTokenProvider jwtTokenProvider,
            @Value("${app.security.whitelist:/api/v1/auth/login,/api/v1/auth/register,/actuator/**}") List<String> whitelist) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.whitelist = whitelist;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        if (HttpMethod.OPTIONS.equals(request.getMethod())) {
            return chain.filter(exchange);
        }

        String path = request.getURI().getPath();

        // 1. Skip validation if the requested path is whitelisted
        boolean isWhitelisted = whitelist.stream()
                .anyMatch(pattern -> pathMatcher.match(pattern, path));

        if (isWhitelisted) {
            return chain.filter(exchange);
        }

        // 2. Extract Authorization Header
        String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith(BEARER_PREFIX)) {
            return Mono.error(new UnauthorizedException("Missing or malformed Authorization header"));
        }

        String token = authHeader.substring(BEARER_PREFIX.length());

        // 3. Validate Token Signature and Expiration
        if (!jwtTokenProvider.validateToken(token)) {
            return Mono.error(new UnauthorizedException("Invalid or expired authentication token"));
        }

        // 4. Extract Claims and Inject Secure Tenant Context Downstream
        try {
            Claims claims = jwtTokenProvider.getClaims(token);
            String userId = claims.getSubject();
            String tenantId = claims.get("tenantId", String.class);
            @SuppressWarnings("unchecked")
            List<String> roles = claims.get("roles", List.class);

            if (tenantId == null || tenantId.isBlank()) {
                return Mono.error(new UnauthorizedException("Tenant context is missing in token claims"));
            }

            ServerHttpRequest.Builder requestBuilder = request.mutate()
                    .header(TENANT_ID_HEADER, tenantId)
                    .header(USER_ID_HEADER, userId);

            if (roles != null && !roles.isEmpty()) {
                requestBuilder.header(ROLES_HEADER, String.join(",", roles));
            }

            ServerWebExchange mutatedExchange = exchange.mutate()
                    .request(requestBuilder.build())
                    .build();

            return chain.filter(mutatedExchange);
        } catch (Exception e) {
            return Mono.error(new UnauthorizedException("Failed to resolve authentication: " + e.getMessage()));
        }
    }

    @Override
    public int getOrder() {
        return -2; // Runs after CorrelationIdFilter but before rate limit processing (which needs X-Tenant-Id)
    }
}
