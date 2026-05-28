package com.cx.auth.adapter.in.rest;

import com.cx.shared.kernel.exception.*;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final String CORRELATION_ID_MDC = "correlationId";

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ErrorEnvelope> handleBusinessException(BusinessException ex) {
        HttpStatus status = determineHttpStatus(ex);
        ErrorEnvelope envelope = new ErrorEnvelope(new ErrorDetail(
                ex.getErrorCode(),
                ex.getMessage(),
                getCorrelationId(),
                Map.of()
        ));
        return ResponseEntity.status(status).body(envelope);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorEnvelope> handleValidationException(MethodArgumentNotValidException ex) {
        Map<String, String> details = new HashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            details.put(error.getField(), error.getDefaultMessage());
        }

        ErrorEnvelope envelope = new ErrorEnvelope(new ErrorDetail(
                "VALIDATION_FAILED",
                "Input parameter validation failed.",
                getCorrelationId(),
                details
        ));
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(envelope);
    }

    @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
    public ResponseEntity<ErrorEnvelope> handleAccessDeniedException(org.springframework.security.access.AccessDeniedException ex) {
        ErrorEnvelope envelope = new ErrorEnvelope(new ErrorDetail(
                "ACCESS_DENIED",
                ex.getMessage(),
                getCorrelationId(),
                Map.of()
        ));
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(envelope);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorEnvelope> handleGenericException(Exception ex) {
        ErrorEnvelope envelope = new ErrorEnvelope(new ErrorDetail(
                "INTERNAL_SERVER_ERROR",
                "An unexpected internal error occurred.",
                getCorrelationId(),
                Map.of()
        ));
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(envelope);
    }

    private HttpStatus determineHttpStatus(BusinessException ex) {
        if (ex instanceof ResourceNotFoundException) return HttpStatus.NOT_FOUND;
        if (ex instanceof UnauthorizedException) return HttpStatus.UNAUTHORIZED;
        if (ex instanceof ValidationException) return HttpStatus.BAD_REQUEST;
        if (ex instanceof ConflictException) return HttpStatus.CONFLICT;
        return HttpStatus.UNPROCESSABLE_ENTITY;
    }

    private String getCorrelationId() {
        String correlationId = MDC.get(CORRELATION_ID_MDC);
        return correlationId != null ? correlationId : UUID.randomUUID().toString();
    }

    public record ErrorEnvelope(ErrorDetail error) {}

    public record ErrorDetail(
            String code,
            String message,
            String correlationId,
            Map<String, ?> details
    ) {}
}
