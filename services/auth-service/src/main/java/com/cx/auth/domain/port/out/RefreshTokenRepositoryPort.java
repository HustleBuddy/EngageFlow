package com.cx.auth.domain.port.out;

import com.cx.auth.domain.model.RefreshToken;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepositoryPort {
    RefreshToken save(RefreshToken refreshToken);
    Optional<RefreshToken> findByToken(String token);
    List<RefreshToken> findActiveTokensByUserId(UUID userId);
    void revokeAllTokensForUser(UUID userId);
}
