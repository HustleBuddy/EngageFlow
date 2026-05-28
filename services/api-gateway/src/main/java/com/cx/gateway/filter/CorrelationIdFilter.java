package com.cx.gateway.filter;

import java.util.UUID;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class CorrelationIdFilter implements GlobalFilter, Ordered {

    public static final String CORRELATION_ID_HEADER = "X-Correlation-Id";
    public static final String CAUSATION_ID_HEADER = "X-Causation-Id";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();

        // 1. Resolve or generate Correlation ID
        String correlationId = request.getHeaders().getFirst(CORRELATION_ID_HEADER);
        if (correlationId == null || correlationId.isBlank()) {
            correlationId = UUID.randomUUID().toString();
        }

        // 2. Resolve Causation ID if present
        String causationId = request.getHeaders().getFirst(CAUSATION_ID_HEADER);

        // 3. Mutate request to inject headers downstream
        final String finalCorrelationId = correlationId;
        ServerHttpRequest.Builder requestBuilder = request.mutate()
                .header(CORRELATION_ID_HEADER, finalCorrelationId);

        if (causationId != null && !causationId.isBlank()) {
            requestBuilder.header(CAUSATION_ID_HEADER, causationId);
        }

        ServerWebExchange mutatedExchange = exchange.mutate()
                .request(requestBuilder.build())
                .build();

        // 4. Expose Correlation ID back in the final response headers (done before to cover error paths)
        mutatedExchange.getResponse().getHeaders().add(CORRELATION_ID_HEADER, finalCorrelationId);

        return chain.filter(mutatedExchange);
    }

    @Override
    public int getOrder() {
        return -3; // Runs first to ensure correlation ID is available for JWT, Logging, and Rate Limiting
    }
}
