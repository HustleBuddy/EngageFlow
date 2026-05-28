package com.cx.auth.application.usecase;

import com.cx.auth.domain.exception.*;
import com.cx.auth.domain.model.RefreshToken;
import com.cx.auth.domain.model.Tenant;
import com.cx.auth.domain.model.User;
import com.cx.auth.domain.port.in.RefreshTokenUseCase;
import com.cx.auth.domain.port.out.RefreshTokenRepositoryPort;
import com.cx.auth.domain.port.out.TenantRepositoryPort;
import com.cx.auth.domain.port.out.TokenCachePort;
import com.cx.auth.domain.port.out.UserRepositoryPort;
import com.cx.shared.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class RefreshTokenService implements RefreshTokenUseCase {
    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);

    private final RefreshTokenRepositoryPort refreshTokenRepository;
    private final UserRepositoryPort userRepository;
    private final TenantRepositoryPort tenantRepository;
    private final TokenCachePort tokenCache;
    private final JwtTokenProvider jwtTokenProvider;
    private final long tokenExpirationMs;
    private final long refreshTokenExpirationMs;

    public RefreshTokenService(RefreshTokenRepositoryPort refreshTokenRepository,
                               UserRepositoryPort userRepository,
                               TenantRepositoryPort tenantRepository,
                               TokenCachePort tokenCache,
                               JwtTokenProvider jwtTokenProvider,
                               long tokenExpirationMs,
                               long refreshTokenExpirationMs) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.tokenCache = tokenCache;
        this.jwtTokenProvider = jwtTokenProvider;
        this.tokenExpirationMs = tokenExpirationMs;
        this.refreshTokenExpirationMs = refreshTokenExpirationMs;
    }

    @Override
    public RefreshResult refresh(RefreshCommand command) {
        String tokenStr = command.refreshToken();
        log.info("Token refresh request received for refresh token hash prefix: {}",
                tokenStr.substring(0, Math.min(tokenStr.length(), 6)));

        // 1. Retrieve refresh token from repository
        RefreshToken refreshToken = refreshTokenRepository.findByToken(tokenStr)
                .orElseThrow(() -> {
                    log.warn("Refresh failed: Token does not exist in persistence store");
                    return new InvalidCredentialsException();
                });

        UUID userId = refreshToken.getUserId();
        UUID tenantId = refreshToken.getTenantId();

        // 2. REUSE DETECTION (Potential Breach)
        if (refreshToken.isRevoked()) {
            log.error("SECURITY ALERT: Suspicious refresh token reuse detected! Token: {} already marked revoked. " +
                      "Triggering automatic session termination for User ID: {} under Tenant ID: {}",
                    tokenStr.substring(0, Math.min(tokenStr.length(), 10)), userId, tenantId);

            // Breach containment: Revoke all refresh tokens for this user in DB and Redis
            refreshTokenRepository.revokeAllTokensForUser(userId);
            tokenCache.invalidateUserTokens(tenantId, userId);

            throw new TokenRevokedException(tokenStr);
        }

        // 3. Expiration Check
        if (refreshToken.isExpired()) {
            log.warn("Refresh failed: Token has expired for User ID: {}", userId);
            throw new TokenExpiredException(tokenStr);
        }

        // 4. Verify Tenant Status
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new TenantNotFoundException(tenantId));
        if (!tenant.isActive()) {
            log.warn("Refresh failed: Tenant {} is suspended", tenantId);
            throw new TenantSuspendedException(tenantId);
        }

        // 5. Verify User Status
        User user = userRepository.findById(tenantId, userId)
                .orElseThrow(() -> new UserNotFoundException(userId));
        if (!user.isActive()) {
            log.warn("Refresh failed: User {} (ID: {}) is deactivated", user.getUsername(), user.getId());
            throw new InvalidCredentialsException();
        }

        // 6. Generate New Refresh Token
        String newRefreshTokenString = UUID.randomUUID().toString().replace("-", "") +
                                       UUID.randomUUID().toString().replace("-", "");
        Instant newExpiryDate = Instant.now().plusMillis(refreshTokenExpirationMs);

        // 7. Revoke Old Token (rotates token)
        refreshToken.revoke(newRefreshTokenString);
        refreshTokenRepository.save(refreshToken); // update old token to revoked

        // 8. Persist New Refresh Token
        RefreshToken newRefreshToken = new RefreshToken(
                UUID.randomUUID(),
                tenantId,
                userId,
                newRefreshTokenString,
                newExpiryDate
        );
        refreshTokenRepository.save(newRefreshToken);

        // 9. Update Redis caches: blacklist old, register new
        tokenCache.blacklistToken(tokenStr, Duration.between(Instant.now(), refreshToken.getExpiryDate()));
        tokenCache.cacheActiveToken(tenantId, userId, newRefreshTokenString, Duration.ofMillis(refreshTokenExpirationMs));

        // 10. Generate New Stateless Access Token (JWT)
        String newAccessToken = jwtTokenProvider.generateToken(
                user.getUsername(),
                user.getTenantId().toString(),
                List.of(user.getRole().name()),
                tokenExpirationMs
        );

        log.info("Successfully rotated refresh token for User ID: {}. New access/refresh pair issued.", userId);

        return new RefreshResult(
                newAccessToken,
                newRefreshTokenString,
                tokenExpirationMs,
                "Bearer"
        );
    }
}
