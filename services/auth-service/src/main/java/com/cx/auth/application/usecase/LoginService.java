package com.cx.auth.application.usecase;

import com.cx.auth.domain.exception.InvalidCredentialsException;
import com.cx.auth.domain.exception.TenantNotFoundException;
import com.cx.auth.domain.exception.TenantSuspendedException;
import com.cx.auth.domain.model.RefreshToken;
import com.cx.auth.domain.model.Tenant;
import com.cx.auth.domain.model.User;
import com.cx.auth.domain.port.in.LoginUseCase;
import com.cx.auth.domain.port.out.RefreshTokenRepositoryPort;
import com.cx.auth.domain.port.out.TenantRepositoryPort;
import com.cx.auth.domain.port.out.TokenCachePort;
import com.cx.auth.domain.port.out.UserRepositoryPort;
import com.cx.shared.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class LoginService implements LoginUseCase {
    private static final Logger log = LoggerFactory.getLogger(LoginService.class);

    private final UserRepositoryPort userRepository;
    private final TenantRepositoryPort tenantRepository;
    private final RefreshTokenRepositoryPort refreshTokenRepository;
    private final TokenCachePort tokenCache;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final long tokenExpirationMs;
    private final long refreshTokenExpirationMs;

    public LoginService(UserRepositoryPort userRepository,
                        TenantRepositoryPort tenantRepository,
                        RefreshTokenRepositoryPort refreshTokenRepository,
                        TokenCachePort tokenCache,
                        PasswordEncoder passwordEncoder,
                        JwtTokenProvider jwtTokenProvider,
                        long tokenExpirationMs,
                        long refreshTokenExpirationMs) {
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.tokenCache = tokenCache;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.tokenExpirationMs = tokenExpirationMs;
        this.refreshTokenExpirationMs = refreshTokenExpirationMs;
    }

    @Override
    public LoginResult login(LoginCommand command) {
        log.info("Authentication request received for user: {} in tenant: {}", command.username(), command.tenantId());

        // 1. Verify tenant exists and is active
        Tenant tenant = tenantRepository.findById(command.tenantId())
                .orElseThrow(() -> {
                    log.warn("Login failed: Tenant {} does not exist", command.tenantId());
                    return new TenantNotFoundException(command.tenantId());
                });

        if (!tenant.isActive()) {
            log.warn("Login failed: Tenant {} is suspended", command.tenantId());
            throw new TenantSuspendedException(command.tenantId());
        }

        // 2. Load user and check active status
        User user = userRepository.findByUsername(command.tenantId(), command.username())
                .orElseThrow(() -> {
                    log.warn("Login failed: User {} not found in tenant {}", command.username(), command.tenantId());
                    return new InvalidCredentialsException();
                });

        if (!user.isActive()) {
            log.warn("Login failed: User {} is inactive in tenant {}", command.username(), command.tenantId());
            throw new InvalidCredentialsException();
        }

        // 3. Match passwords
        if (!passwordEncoder.matches(command.password(), user.getPasswordHash())) {
            log.warn("Login failed: Password mismatch for user {} in tenant {}", command.username(), command.tenantId());
            throw new InvalidCredentialsException();
        }

        // 4. Generate Access Token (stateless JWT)
        String accessToken = jwtTokenProvider.generateToken(
                user.getUsername(),
                user.getTenantId().toString(),
                List.of(user.getRole().name()),
                tokenExpirationMs
        );

        // 5. Generate Refresh Token
        String refreshTokenString = UUID.randomUUID().toString().replace("-", "") +
                                    UUID.randomUUID().toString().replace("-", "");
        Instant expiryDate = Instant.now().plusMillis(refreshTokenExpirationMs);

        RefreshToken refreshToken = new RefreshToken(
                UUID.randomUUID(),
                user.getTenantId(),
                user.getId(),
                refreshTokenString,
                expiryDate
        );

        // 6. Persist to DB and write to Redis Cache
        refreshTokenRepository.save(refreshToken);
        tokenCache.cacheActiveToken(
                user.getTenantId(),
                user.getId(),
                refreshTokenString,
                Duration.ofMillis(refreshTokenExpirationMs)
        );

        log.info("User {} (ID: {}) authenticated successfully in tenant: {}. Token issued.",
                user.getUsername(), user.getId(), user.getTenantId());

        return new LoginResult(
                accessToken,
                refreshTokenString,
                tokenExpirationMs,
                "Bearer"
        );
    }
}
