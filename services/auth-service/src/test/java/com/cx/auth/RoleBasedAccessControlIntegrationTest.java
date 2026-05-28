package com.cx.auth;

import com.cx.auth.adapter.in.rest.AuthController;
import com.cx.auth.domain.model.Role;
import com.cx.auth.domain.model.Tenant;
import com.cx.auth.domain.model.User;
import com.cx.auth.domain.port.out.TenantRepositoryPort;
import com.cx.auth.domain.port.out.TokenCachePort;
import com.cx.auth.domain.port.out.UserRepositoryPort;
import com.cx.shared.security.JwtTokenProvider;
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
import java.util.List;
import java.util.UUID;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public class RoleBasedAccessControlIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TenantRepositoryPort tenantRepository;

    @Autowired
    private UserRepositoryPort userRepository;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private TokenCachePort tokenCache;

    private UUID tenantId;
    private String customerToken;
    private String adminToken;

    @BeforeEach
    void setUp() {
        tenantId = UUID.randomUUID();
        tenantRepository.save(new Tenant(tenantId, "Secure Tenant"));

        // Save a test Admin and Customer in DB
        User testCustomer = new User(UUID.randomUUID(), tenantId, "john_cust", "pw", "john@mail.com", Role.CUSTOMER);
        User testAdmin = new User(UUID.randomUUID(), tenantId, "jane_admin", "pw", "jane@mail.com", Role.ADMIN);
        userRepository.save(testCustomer);
        userRepository.save(testAdmin);

        // Generate signed JWTs
        customerToken = jwtTokenProvider.generateToken("john_cust", tenantId.toString(), List.of("CUSTOMER"), 3600000);
        adminToken = jwtTokenProvider.generateToken("jane_admin", tenantId.toString(), List.of("ADMIN"), 3600000);
    }

    @Test
    void shouldAllowPublicRegistrationOfCustomers() throws Exception {
        AuthController.RegisterCustomerRequest customerRequest = new AuthController.RegisterCustomerRequest(
                tenantId,
                "new_customer",
                "pwd123",
                "new_cust@mail.com"
        );

        mockMvc.perform(post("/api/v1/auth/register/customer")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(customerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("CUSTOMER"));
    }

    @Test
    void shouldRejectStaffRegistrationForUnauthenticatedUsers() throws Exception {
        AuthController.RegisterStaffRequest staffRequest = new AuthController.RegisterStaffRequest(
                tenantId,
                "agent_bob",
                "pwd123",
                "bob@mail.com",
                Role.AGENT
        );

        mockMvc.perform(post("/api/v1/auth/register/staff")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(staffRequest)))
                .andExpect(status().isForbidden()); // Spring security rejects unauthenticated
    }

    @Test
    void shouldRejectStaffRegistrationForCustomerRole() throws Exception {
        AuthController.RegisterStaffRequest staffRequest = new AuthController.RegisterStaffRequest(
                tenantId,
                "agent_bob",
                "pwd123",
                "bob@mail.com",
                Role.AGENT
        );

        mockMvc.perform(post("/api/v1/auth/register/staff")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(staffRequest)))
                .andExpect(status().isForbidden()); // Security pre-authorize keeps Customers away
    }

    @Test
    void shouldAllowStaffRegistrationForAdminRole() throws Exception {
        AuthController.RegisterStaffRequest staffRequest = new AuthController.RegisterStaffRequest(
                tenantId,
                "agent_bob",
                "pwd123",
                "bob@mail.com",
                Role.AGENT
        );

        mockMvc.perform(post("/api/v1/auth/register/staff")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(staffRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("AGENT"))
                .andExpect(jsonPath("$.username").value("agent_bob"))
                .andExpect(jsonPath("$.tenantId").value(tenantId.toString()));
    }
}
