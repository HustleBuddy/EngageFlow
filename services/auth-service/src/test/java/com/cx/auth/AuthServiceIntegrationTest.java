package com.cx.auth;

import com.cx.auth.adapter.in.rest.AuthController;
import com.cx.auth.domain.model.Role;
import com.cx.auth.domain.model.Tenant;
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
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public class AuthServiceIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TenantRepositoryPort tenantRepository;

    @Autowired
    private UserRepositoryPort userRepository;

    @MockBean
    private TokenCachePort tokenCache; // Mock Redis token cache adapter for isolated offline test runs

    private UUID tenantAId;
    private UUID tenantBId;

    @BeforeEach
    void setUp() {
        tenantAId = UUID.randomUUID();
        tenantBId = UUID.randomUUID();

        // Save active test tenants
        tenantRepository.save(new Tenant(tenantAId, "Tenant Alpha"));
        tenantRepository.save(new Tenant(tenantBId, "Tenant Beta"));
    }

    @Test
    void shouldRegisterAndAuthenticateCustomerSuccessfully() throws Exception {
        String username = "customer_john";
        String email = "john@example.com";
        String password = "securePassword123";

        // 1. Register Public Customer Account
        AuthController.RegisterCustomerRequest regRequest = new AuthController.RegisterCustomerRequest(
                tenantAId,
                username,
                password,
                email
        );

        mockMvc.perform(post("/api/v1/auth/register/customer")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(regRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.tenantId").value(tenantAId.toString()))
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // Verify persisted user in DB
        assertNotNull(userRepository.findByUsername(tenantAId, username).orElse(null));

        // 2. Login Successfully
        AuthController.TokenRequest loginRequest = new AuthController.TokenRequest(
                username,
                password,
                tenantAId
        );

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(3600000));
    }

    @Test
    void shouldRejectLoginWithInvalidPassword() throws Exception {
        String username = "customer_jane";
        String email = "jane@example.com";
        String password = "correctPassword";

        // Register user
        AuthController.RegisterCustomerRequest regRequest = new AuthController.RegisterCustomerRequest(
                tenantAId,
                username,
                password,
                email
        );
        mockMvc.perform(post("/api/v1/auth/register/customer")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(regRequest)));

        // Login with bad password
        AuthController.TokenRequest loginRequest = new AuthController.TokenRequest(
                username,
                "wrongPassword",
                tenantAId
        );

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED_ACCESS"));
    }

    @Test
    void shouldEnforceTenantIsolationAndRejectCrossTenantLogin() throws Exception {
        String username = "tenant_user";
        String email = "tenant_user@example.com";
        String password = "sharedPassword123";

        // Register user under Tenant Alpha (tenantAId)
        AuthController.RegisterCustomerRequest regRequest = new AuthController.RegisterCustomerRequest(
                tenantAId,
                username,
                password,
                email
        );
        mockMvc.perform(post("/api/v1/auth/register/customer")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(regRequest)))
                .andExpect(status().isCreated());

        // Attempt login under Tenant Beta (tenantBId)
        AuthController.TokenRequest crossLoginRequest = new AuthController.TokenRequest(
                username,
                password,
                tenantBId
        );

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(crossLoginRequest)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED_ACCESS"));
    }
}
