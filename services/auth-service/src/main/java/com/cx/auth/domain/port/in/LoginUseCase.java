package com.cx.auth.domain.port.in;

import java.util.UUID;

public interface LoginUseCase {
    LoginResult login(LoginCommand command);

    record LoginCommand(
            String username,
            String password,
            UUID tenantId
    ) {}

    record LoginResult(
            String accessToken,
            String refreshToken,
            long expiresIn,
            String tokenType
    ) {}
}
