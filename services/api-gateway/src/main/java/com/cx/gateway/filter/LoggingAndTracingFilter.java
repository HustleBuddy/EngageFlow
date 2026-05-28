package com.cx.gateway.filter;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class LoggingAndTracingFilter implements GlobalFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(LoggingAndTracingFilter.class);
    private static final String CORRELATION_ID_HEADER = "X-Correlation-Id";
    private static final String TENANT_ID_HEADER = "X-Tenant-Id";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        long startTime = System.currentTimeMillis();
        ServerHttpRequest request = exchange.getRequest();

        String path = request.getURI().getPath();
        String method = request.getMethod().name();
        String correlationId = request.getHeaders().getFirst(CORRELATION_ID_HEADER);
        String tenantId = request.getHeaders().getFirst(TENANT_ID_HEADER);

        log.info("INBOUND REQUEST: [{}] {} | correlationId={} tenantId={}",
                method, path, correlationId, tenantId != null ? tenantId : "anonymous");

        return chain.filter(exchange)
                .then(Mono.fromRunnable(() -> {
                    long duration = System.currentTimeMillis() - startTime;
                    int statusCode = exchange.getResponse().getStatusCode() != null
                            ? exchange.getResponse().getStatusCode().value()
                            : 500;

                    log.info("OUTBOUND RESPONSE: [{}] {} | status={} duration={}ms | correlationId={} tenantId={}",
                            method, path, statusCode, duration, correlationId, tenantId != null ? tenantId : "anonymous");
                }));
    }

    @Override
    public int getOrder() {
        return 0; // Runs after route matching and header injection are done
    }
}
