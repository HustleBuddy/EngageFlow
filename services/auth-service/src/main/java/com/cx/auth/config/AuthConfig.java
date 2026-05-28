package com.cx.auth.config;

import com.cx.auth.application.usecase.LoginService;
import com.cx.auth.application.usecase.RefreshTokenService;
import com.cx.auth.application.usecase.RegisterUserService;
import com.cx.auth.domain.model.Role;
import com.cx.auth.domain.model.Tenant;
import com.cx.auth.domain.model.User;
import com.cx.auth.domain.port.in.LoginUseCase;
import com.cx.auth.domain.port.in.RefreshTokenUseCase;
import com.cx.auth.domain.port.in.RegisterUserUseCase;
import com.cx.auth.domain.port.out.RefreshTokenRepositoryPort;
import com.cx.auth.domain.port.out.TenantRepositoryPort;
import com.cx.auth.domain.port.out.TokenCachePort;
import com.cx.auth.domain.port.out.UserRepositoryPort;
import com.cx.shared.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import com.cx.shared.observability.CorrelationFilter;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.UUID;

@Configuration
public class AuthConfig {
    private static final Logger log = LoggerFactory.getLogger(AuthConfig.class);

    @Bean
    public FilterRegistrationBean<CorrelationFilter> correlationFilter() {
        FilterRegistrationBean<CorrelationFilter> registrationBean = new FilterRegistrationBean<>();
        registrationBean.setFilter(new CorrelationFilter());
        registrationBean.addUrlPatterns("/api/*");
        registrationBean.setOrder(1); // Set high priority to inject correlation context early
        return registrationBean;
    }

    @Bean
    public RegisterUserUseCase registerUserUseCase(
            UserRepositoryPort userRepository,
            TenantRepositoryPort tenantRepository,
            PasswordEncoder passwordEncoder) {
        return new RegisterUserService(userRepository, tenantRepository, passwordEncoder);
    }

    @Bean
    public LoginUseCase loginUseCase(
            UserRepositoryPort userRepository,
            TenantRepositoryPort tenantRepository,
            RefreshTokenRepositoryPort refreshTokenRepository,
            TokenCachePort tokenCache,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            @Value("${app.jwt.expiration-ms:86400000}") long tokenExpirationMs,
            @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshTokenExpirationMs) {
        return new LoginService(
                userRepository,
                tenantRepository,
                refreshTokenRepository,
                tokenCache,
                passwordEncoder,
                jwtTokenProvider,
                tokenExpirationMs,
                refreshTokenExpirationMs
        );
    }

    @Bean
    public RefreshTokenUseCase refreshTokenUseCase(
            RefreshTokenRepositoryPort refreshTokenRepository,
            UserRepositoryPort userRepository,
            TenantRepositoryPort tenantRepository,
            TokenCachePort tokenCache,
            JwtTokenProvider jwtTokenProvider,
            @Value("${app.jwt.expiration-ms:86400000}") long tokenExpirationMs,
            @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshTokenExpirationMs) {
        return new RefreshTokenService(
                refreshTokenRepository,
                userRepository,
                tenantRepository,
                tokenCache,
                jwtTokenProvider,
                tokenExpirationMs,
                refreshTokenExpirationMs
        );
    }

    /**
     * Seeds initial default tenant and users in dev or test environments.
     */
    @Bean
    @Profile({"dev", "test", "default"})
    public CommandLineRunner seedDataRunner(
            TenantRepositoryPort tenantRepository,
            UserRepositoryPort userRepository,
            PasswordEncoder passwordEncoder) {
        return args -> {
            log.info("Starting authentication database seeding runner...");

            // Canonical Tenant ID from AGENTS.md
            UUID seedTenantId = UUID.fromString("8d0938f0-9e33-4fd5-b742-0ecb75fd8538");

            // Seed Default Tenant if not present
            if (tenantRepository.findById(seedTenantId).isEmpty()) {
                log.info("Seeding default tenant: EngageFlow Main (ID: {})", seedTenantId);
                Tenant seedTenant = new Tenant(seedTenantId, "EngageFlow Main");
                tenantRepository.save(seedTenant);
            }

            // Seed Administrative User
            seedUser(userRepository, passwordEncoder, seedTenantId, "admin", "admin123", "admin@engageflow.com", Role.ADMIN);

            // Seed Agent User
            seedUser(userRepository, passwordEncoder, seedTenantId, "agent", "agent123", "agent@engageflow.com", Role.AGENT);

            // Seed Supervisor User
            seedUser(userRepository, passwordEncoder, seedTenantId, "supervisor", "supervisor123", "supervisor@engageflow.com", Role.SUPERVISOR);

            // Seed Customer User
            seedUser(userRepository, passwordEncoder, seedTenantId, "customer", "customer123", "customer@engageflow.com", Role.CUSTOMER);

            log.info("Authentication database seeding complete!");
        };
    }

    private void seedUser(UserRepositoryPort userRepository,
                          PasswordEncoder passwordEncoder,
                          UUID tenantId,
                          String username,
                          String plainPassword,
                          String email,
                          Role role) {
        if (!userRepository.existsByUsername(tenantId, username)) {
            log.info("Seeding default user: {} with role: {} in tenant: {}", username, role, tenantId);
            String hashedPw = passwordEncoder.encode(plainPassword);
            User user = new User(
                    UUID.randomUUID(),
                    tenantId,
                    username,
                    hashedPw,
                    email,
                    role
            );
            userRepository.save(user);
        }
    }
}
