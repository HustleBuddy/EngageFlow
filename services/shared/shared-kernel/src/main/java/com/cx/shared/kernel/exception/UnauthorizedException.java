package com.cx.shared.kernel.exception;

public class UnauthorizedException extends BusinessException {
    public UnauthorizedException(String message) {
        super("UNAUTHORIZED_ACCESS", message);
    }
}
