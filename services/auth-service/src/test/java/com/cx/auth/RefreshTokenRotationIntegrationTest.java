package com.cx.auth;

import com.cx.auth.adapter.in.rest.AuthController;
import com.cx.auth.domain.model.RefreshToken;
import com.cx.auth.domain.model.Role;
import com.cx.auth.domain.model.Tenant;
import com.cx.auth.domain.model.User;
import com.cx.auth.domain.port.out.RefreshTokenRepositoryPort;
import com.cx.auth.domain.port.out.TenantRepositoryPort;
import com.cx.auth.domain.port.out.TokenCachePort;
import com.cx.auth.domain.port.out.UserRepositoryPort;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public class RefreshTokenRotationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TenantRepositoryPort tenantRepository;

    @Autowired
    private UserRepositoryPort userRepository;

    @Autowired
    private RefreshTokenRepositoryPort refreshTokenRepository;

    @MockBean
    private TokenCachePort tokenCache;

    private UUID tenantId;
    private User testUser;

    @BeforeEach
    void setUp() {
        tenantId = UUID.randomUUID();
        tenantRepository.save(new Tenant(tenantId, "Delta Tenant"));

        testUser = new User(
                UUID.randomUUID(),
                tenantId,
                "token_rotator",
                "hashedPw",
                "rotator@example.com",
                Role.AGENT
        );
        userRepository.save(testUser);
    }

    @Test
    void shouldRotateTokenSuccessfully() throws Exception {
        String activeTokenStr = "active_refresh_token_1234567890";
        Instant expiry = Instant.now().plusSeconds(3600);

        RefreshToken activeToken = new RefreshToken(
                UUID.randomUUID(),
                tenantId,
                testUser.getId(),
                activeTokenStr,
                expiry
        );
        refreshTokenRepository.save(activeToken);

        AuthController.RefreshRequest refreshRequest = new AuthController.RefreshRequest(activeTokenStr);

        // Perform Rotate request
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(refreshRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").value(org.hamcrest.Matchers.not(activeTokenStr)));

        // Verify the old token in database is now marked as revoked
        RefreshToken updatedOldToken = refreshTokenRepository.findByToken(activeTokenStr).orElseThrow();
        assertTrue(updatedOldToken.isRevoked());
        assertNotNull(updatedOldToken.getReplacedByToken());

        // Verify new token is saved in repository as active
        RefreshToken newPersistedToken = refreshTokenRepository.findByToken(updatedOldToken.getReplacedByToken()).orElseThrow();
        assertEquals(testUser.getId(), newPersistedToken.getUserId());
        assertTrue(!newPersistedToken.isRevoked());
    }

    @Test
    void shouldDetectTokenReuseAndRevokeAllUserTokens() throws Exception {
        String leakedTokenStr = "leaked_and_revoked_refresh_token";
        String childTokenStr = "child_active_refresh_token";
        Instant expiry = Instant.now().plusSeconds(3600);

        // 1. Create a revoked refresh token in the system
        RefreshToken revokedToken = new RefreshToken(
                UUID.randomUUID(),
                tenantId,
                testUser.getId(),
                leakedTokenStr,
                expiry,
                true, // Already marked revoked!
                childTokenStr,
                Instant.now()
        );
        refreshTokenRepository.save(revokedToken);

        // 2. Create another active refresh token belonging to the same user
        RefreshToken anotherActiveToken = new RefreshToken(
                UUID.randomUUID(),
                tenantId,
                testUser.getId(),
                "another_valid_active_token",
                expiry
        );
        refreshTokenRepository.save(anotherActiveToken);

        // 3. Attempt to exchange the already revoked token
        AuthController.RefreshRequest reuseRequest = new AuthController.RefreshRequest(leakedTokenStr);

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reuseRequest)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED_ACCESS"));

        // 4. Verify Containment: ALL refresh tokens for the rotator user are now revoked in DB!
        List<RefreshToken> activeTokensRemaining = refreshTokenRepository.findActiveTokensByUserId(testUser.getId());
        assertTrue(activeTokensRemaining.isEmpty(), "All user refresh tokens should be revoked upon reuse detection!");

        // 5. Verify the cache invalidation port was triggered to clean up Redis active keys
        verify(tokenCache, times(1)).invalidateUserTokens(tenantId, testUser.getId());
    }
}
