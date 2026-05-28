package com.cx.auth.domain.port.in;

public interface RefreshTokenUseCase {
    RefreshResult refresh(RefreshCommand command);

    record RefreshCommand(
            String refreshToken
    ) {}

    record RefreshResult(
            String accessToken,
            String refreshToken,
            long expiresIn,
            String tokenType
    ) {}
}
