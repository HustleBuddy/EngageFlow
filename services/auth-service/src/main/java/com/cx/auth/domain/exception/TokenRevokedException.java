package com.cx.auth.domain.exception;

import com.cx.shared.kernel.exception.UnauthorizedException;

public class TokenRevokedException extends UnauthorizedException {
    public TokenRevokedException(String token) {
        super("Refresh token has been revoked: " + token);
    }
}
