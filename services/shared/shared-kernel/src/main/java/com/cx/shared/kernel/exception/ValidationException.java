package com.cx.shared.kernel.exception;

import java.util.Collections;
import java.util.Map;

public class ValidationException extends BusinessException {
    private final Map<String, String> errors;

    public ValidationException(String message) {
        super("VALIDATION_FAILED", message);
        this.errors = Collections.emptyMap();
    }

    public ValidationException(String message, Map<String, String> errors) {
        super("VALIDATION_FAILED", message);
        this.errors = Map.copyOf(errors);
    }

    public Map<String, String> getErrors() {
        return errors;
    }
}
