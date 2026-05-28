package com.cx.auth.adapter.in.rest;

import com.cx.auth.domain.model.Role;
import com.cx.auth.domain.model.User;
import com.cx.auth.domain.port.in.LoginUseCase;
import com.cx.auth.domain.port.in.RefreshTokenUseCase;
import com.cx.auth.domain.port.in.RegisterUserUseCase;
import com.cx.auth.domain.port.out.RefreshTokenRepositoryPort;
import com.cx.auth.domain.port.out.TokenCachePort;
import com.cx.shared.kernel.TenantContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication Controller", description = "Endpoints for user authentication, registration, and session management")
public class AuthController {
    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final LoginUseCase loginUseCase;
    private final RefreshTokenUseCase refreshTokenUseCase;
    private final RegisterUserUseCase registerUserUseCase;
    private final RefreshTokenRepositoryPort refreshTokenRepository;
    private final TokenCachePort tokenCache;

    public AuthController(LoginUseCase loginUseCase,
                          RefreshTokenUseCase refreshTokenUseCase,
                          RegisterUserUseCase registerUserUseCase,
                          RefreshTokenRepositoryPort refreshTokenRepository,
                          TokenCachePort tokenCache) {
        this.loginUseCase = loginUseCase;
        this.refreshTokenUseCase = refreshTokenUseCase;
        this.registerUserUseCase = registerUserUseCase;
        this.refreshTokenRepository = refreshTokenRepository;
        this.tokenCache = tokenCache;
    }

    @PostMapping("/token")
    @Operation(summary = "Acquire authentication tokens (Login)", description = "Authenticates credentials and returns access and refresh tokens")
    public ResponseEntity<TokenResponse> acquireToken(@Valid @RequestBody TokenRequest request) {
        LoginUseCase.LoginResult result = loginUseCase.login(new LoginUseCase.LoginCommand(
                request.username(),
                request.password(),
                request.tenantId()
        ));
        return ResponseEntity.ok(new TokenResponse(
                result.accessToken(),
                result.refreshToken(),
                result.tokenType(),
                result.expiresIn()
        ));
    }

    @PostMapping("/login")
    @Operation(summary = "Acquire tokens (Alias of /token)", description = "Authenticates credentials and returns access and refresh tokens")
    public ResponseEntity<TokenResponse> login(@Valid @RequestBody TokenRequest request) {
        return acquireToken(request);
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh token", description = "Exchanges a valid refresh token for a brand new rotated token pair")
    public ResponseEntity<TokenResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        RefreshTokenUseCase.RefreshResult result = refreshTokenUseCase.refresh(
                new RefreshTokenUseCase.RefreshCommand(request.refreshToken())
        );
        return ResponseEntity.ok(new TokenResponse(
                result.accessToken(),
                result.refreshToken(),
                result.tokenType(),
                result.expiresIn()
        ));
    }

    @PostMapping("/register/customer")
    @Operation(summary = "Register customer account", description = "Public intake registration endpoint for CUSTOMER role accounts")
    public ResponseEntity<UserDto> registerCustomer(@Valid @RequestBody RegisterCustomerRequest request) {
        User user = registerUserUseCase.register(new RegisterUserUseCase.RegisterCommand(
                request.tenantId(),
                request.username(),
                request.password(),
                request.email(),
                Role.CUSTOMER
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(user));
    }

    @PostMapping("/register/staff")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Register system staff account (Admin Only)", description = "Secured registration endpoint for AGENT, SUPERVISOR, or ADMIN role accounts")
    public ResponseEntity<UserDto> registerStaff(@Valid @RequestBody RegisterStaffRequest request) {
        User user = registerUserUseCase.register(new RegisterUserUseCase.RegisterCommand(
                request.tenantId(),
                request.username(),
                request.password(),
                request.email(),
                request.role()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(user));
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Get current authenticated context", description = "Retrieves information about the current authenticated user context")
    public ResponseEntity<CurrentUserResponse> getCurrentUser(Authentication authentication) {
        String username = authentication.getName();
        String tenantId = TenantContext.getTenantId().map(com.cx.shared.kernel.TenantId::toString).orElse("unknown");
        String role = authentication.getAuthorities().stream()
                .map(a -> a.getAuthority().replace("ROLE_", ""))
                .findFirst()
                .orElse("unknown");

        return ResponseEntity.ok(new CurrentUserResponse(username, tenantId, role));
    }

    @PostMapping("/logout")
    @Operation(summary = "Log out user session", description = "Immediately revokes the provided refresh token and invalidates active caches")
    public ResponseEntity<Void> logout(@Valid @RequestBody RefreshRequest request) {
        log.info("Logout request received for token prefix: {}", request.refreshToken().substring(0, Math.min(request.refreshToken().length(), 6)));
        
        // Revoke token in DB and cache
        refreshTokenRepository.findByToken(request.refreshToken()).ifPresent(token -> {
            token.revoke(null);
            refreshTokenRepository.save(token);
            tokenCache.blacklistToken(request.refreshToken(), java.time.Duration.ofHours(24));
            log.info("Successfully revoked token and blacklisted session in cache");
        });

        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    private UserDto toDto(User user) {
        return new UserDto(
                user.getId(),
                user.getTenantId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                user.getStatus()
        );
    }

    // Requests and Responses DTO Records
    public record TokenRequest(
            @NotBlank(message = "Username cannot be empty") String username,
            @NotBlank(message = "Password cannot be empty") String password,
            @NotNull(message = "Tenant ID cannot be null") UUID tenantId
    ) {}

    public record RefreshRequest(
            @NotBlank(message = "Refresh token cannot be empty") String refreshToken
    ) {}

    public record RegisterCustomerRequest(
            @NotNull(message = "Tenant ID cannot be null") UUID tenantId,
            @NotBlank(message = "Username cannot be empty") String username,
            @NotBlank(message = "Password cannot be empty") String password,
            @Email(message = "Must be a valid email format") @NotBlank(message = "Email cannot be empty") String email
    ) {}

    public record RegisterStaffRequest(
            @NotNull(message = "Tenant ID cannot be null") UUID tenantId,
            @NotBlank(message = "Username cannot be empty") String username,
            @NotBlank(message = "Password cannot be empty") String password,
            @Email(message = "Must be a valid email format") @NotBlank(message = "Email cannot be empty") String email,
            @NotNull(message = "Role cannot be null") Role role
    ) {}

    public record TokenResponse(
            String token,
            String refreshToken,
            String tokenType,
            long expiresIn
    ) {}

    public record UserDto(
            UUID id,
            UUID tenantId,
            String username,
            String email,
            Role role,
            String status
    ) {}

    public record CurrentUserResponse(
            String username,
            String tenantId,
            String role
    ) {}
}
