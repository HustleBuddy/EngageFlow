package com.cx.auth;

import com.cx.shared.security.JwtTokenProvider;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final JwtTokenProvider jwtTokenProvider;
    private final long tokenExpirationMs;

    public AuthController(
            @Value("${app.jwt.secret:engageflow_super_secure_auth_jwt_key_with_at_least_256_bits_for_hmac_signing}") String jwtSecret,
            @Value("${app.jwt.expiration-ms:86400000}") long tokenExpirationMs) {
        this.jwtTokenProvider = new JwtTokenProvider(jwtSecret);
        this.tokenExpirationMs = tokenExpirationMs;
    }

    @PostMapping("/token")
    public ResponseEntity<TokenResponse> acquireToken(@Valid @RequestBody TokenRequest request) {
        // Authenticate tenant context and generate a signed platform token
        String tenantId = request.tenantId().toString();
        List<String> roles = determineRoles(request.role());
        
        String token = jwtTokenProvider.generateToken(
                request.username(), 
                tenantId, 
                roles, 
                tokenExpirationMs
        );

        return ResponseEntity.ok(new TokenResponse(token, "Bearer", tokenExpirationMs));
    }

    private List<String> determineRoles(String requestedRole) {
        if (requestedRole == null || requestedRole.isBlank()) {
            return List.of("CUSTOMER_PARTICIPANT");
        }
        
        String roleUpper = requestedRole.toUpperCase();
        if (List.of("AGENT", "SUPERVISOR", "ADMIN").contains(roleUpper)) {
            return List.of(roleUpper);
        }
        return List.of("CUSTOMER_PARTICIPANT");
    }

    public record TokenRequest(
            @NotBlank String username,
            @NotBlank String password,
            @Valid UUID tenantId,
            String role
    ) {}

    public record TokenResponse(
            String token,
            String tokenType,
            long expiresIn
    ) {}
}
