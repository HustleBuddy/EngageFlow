package com.cx.auth.domain.exception;

import com.cx.shared.kernel.exception.UnauthorizedException;

public class InvalidCredentialsException extends UnauthorizedException {
    public InvalidCredentialsException() {
        super("Invalid username or password");
    }
}
