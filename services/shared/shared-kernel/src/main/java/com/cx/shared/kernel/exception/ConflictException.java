package com.cx.shared.kernel.exception;

public class ConflictException extends BusinessException {
    public ConflictException(String message) {
        super("STATE_CONFLICT", message);
    }
}
