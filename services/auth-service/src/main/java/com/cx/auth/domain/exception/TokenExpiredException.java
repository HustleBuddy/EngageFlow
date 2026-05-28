package com.cx.auth.domain.exception;

import com.cx.shared.kernel.exception.UnauthorizedException;

public class TokenExpiredException extends UnauthorizedException {
    public TokenExpiredException(String token) {
        super("Refresh token has expired: " + token);
    }
}
