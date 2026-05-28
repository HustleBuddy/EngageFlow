package com.cx.shared.observability;

import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.MDC;

public class CorrelationFilter implements Filter {
    private static final String CORRELATION_ID_HEADER = "X-Correlation-Id";
    private static final String CAUSATION_ID_HEADER = "X-Causation-Id";
    private static final String TENANT_ID_HEADER = "X-Tenant-Id";

    private static final String CORRELATION_ID_MDC = "correlationId";
    private static final String CAUSATION_ID_MDC = "causationId";
    private static final String TENANT_ID_MDC = "tenantId";

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        if (request instanceof HttpServletRequest httpRequest && response instanceof HttpServletResponse httpResponse) {
            
            // Resolve or generate Correlation ID
            String correlationId = httpRequest.getHeader(CORRELATION_ID_HEADER);
            if (correlationId == null || correlationId.isBlank()) {
                correlationId = UUID.randomUUID().toString();
            }
            
            String causationId = httpRequest.getHeader(CAUSATION_ID_HEADER);
            String tenantIdStr = httpRequest.getHeader(TENANT_ID_HEADER);

            // Put context values in MDC
            MDC.put(CORRELATION_ID_MDC, correlationId);
            if (causationId != null && !causationId.isBlank()) {
                MDC.put(CAUSATION_ID_MDC, causationId);
            }
            
            if (tenantIdStr != null && !tenantIdStr.isBlank()) {
                MDC.put(TENANT_ID_MDC, tenantIdStr);
                try {
                    TenantContext.setTenantId(TenantId.fromString(tenantIdStr));
                } catch (Exception e) {
                    // Log malformed tenant UUID or ignore to let auth filter reject
                }
            }

            // Expose Correlation ID back in response header
            httpResponse.setHeader(CORRELATION_ID_HEADER, correlationId);

            try {
                chain.doFilter(request, response);
            } finally {
                // Ensure context cleanup to prevent ThreadLocal and MDC leakage
                MDC.clear();
                TenantContext.clear();
            }
        } else {
            chain.doFilter(request, response);
        }
    }
}
