package com.cx.gateway.exception;

import com.cx.shared.kernel.exception.BusinessException;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.web.error.ErrorAttributeOptions;
import org.springframework.boot.web.reactive.error.DefaultErrorAttributes;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.server.ServerRequest;
import org.springframework.web.server.ResponseStatusException;

@Component
public class GlobalErrorAttributes extends DefaultErrorAttributes {

    @Override
    public Map<String, Object> getErrorAttributes(ServerRequest request, ErrorAttributeOptions options) {
        Throwable error = getError(request);
        Map<String, Object> errorAttributes = new HashMap<>();

        String correlationId = request.headers().firstHeader("X-Correlation-Id");
        if (correlationId == null || correlationId.isBlank()) {
            correlationId = UUID.randomUUID().toString();
        }

        String code = "INTERNAL_SERVER_ERROR";
        String message = "An unexpected error occurred.";
        Map<String, Object> details = new HashMap<>();

        if (error instanceof BusinessException businessException) {
            code = businessException.getErrorCode();
            message = businessException.getMessage();
        } else if (error instanceof ResponseStatusException rse) {
            int rawStatus = rse.getStatusCode().value();
            if (rawStatus == 429) {
                code = "RATE_LIMIT_EXCEEDED";
                message = "Too many requests. Please try again later.";
            } else {
                code = rse.getStatusCode().toString();
                message = rse.getReason();
            }
        } else if (error != null) {
            message = error.getMessage();
        }

        Map<String, Object> errorDetail = new HashMap<>();
        errorDetail.put("code", code);
        errorDetail.put("message", message);
        errorDetail.put("correlationId", correlationId);
        errorDetail.put("details", details);

        errorAttributes.put("error", errorDetail);
        return errorAttributes;
    }
}
