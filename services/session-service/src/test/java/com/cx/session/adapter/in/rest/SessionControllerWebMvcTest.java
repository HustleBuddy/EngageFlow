package com.cx.session.adapter.in.rest;

import com.cx.session.application.command.CreateCustomerSessionCommand;
import com.cx.session.application.command.JoinSessionCommand;
import com.cx.session.application.port.in.CreateCustomerSessionUseCase;
import com.cx.session.application.port.in.GetEngagementSessionUseCase;
import com.cx.session.application.port.in.JoinEngagementSessionUseCase;
import com.cx.session.domain.EngagementSession;
import com.cx.session.domain.SessionId;
import com.cx.session.domain.SessionType;
import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Collections;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(SessionController.class)
class SessionControllerWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private CreateCustomerSessionUseCase createCustomerSessionUseCase;

    @MockBean
    private GetEngagementSessionUseCase getEngagementSessionUseCase;

    @MockBean
    private JoinEngagementSessionUseCase joinEngagementSessionUseCase;

    @MockBean
    private com.cx.session.application.port.in.GenerateJitsiJoinInfoUseCase generateJitsiJoinInfoUseCase;

    private UUID tenantUuid;
    private TenantId tenantId;

    @BeforeEach
    void setUp() {
        tenantUuid = UUID.randomUUID();
        tenantId = new TenantId(tenantUuid);
        // Establish mock tenant context as set by CorrelationFilter/Auth in production
        TenantContext.setTenantId(tenantId);
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
    }

    @Test
    void shouldCreateSessionAndReturnCreatedStatus() throws Exception {
        UUID customerId = UUID.randomUUID();
        SessionController.CreateSessionRequest request = new SessionController.CreateSessionRequest(
                customerId,
                SessionType.VIDEO,
                "WEB"
        );

        EngagementSession mockSession = new EngagementSession(
                SessionId.generate(),
                tenantId,
                customerId,
                SessionType.VIDEO,
                "room-123",
                "WEB",
                "system",
                "corr-123"
        );

        when(createCustomerSessionUseCase.createSession(any(CreateCustomerSessionCommand.class))).thenReturn(mockSession);

        mockMvc.perform(post("/api/v1/sessions")
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .header("X-Tenant-Id", tenantUuid.toString()) // Populated for CorrelationFilter fallback if needed
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonResult -> {
                    // Check schema mappings
                    String content = jsonResult.getResponse().getContentAsString();
                    org.junit.jupiter.api.Assertions.assertTrue(content.contains("jitsiRoomName"));
                })
                .andExpect(jsonPath("$.customerId").value(customerId.toString()))
                .andExpect(jsonPath("$.sessionType").value("VIDEO"))
                .andExpect(jsonPath("$.status").value("CREATED"));

        verify(createCustomerSessionUseCase, times(1)).createSession(any());
    }

    @Test
    void shouldReturnBadRequestWhenCreateSessionMissingParameters() throws Exception {
        SessionController.CreateSessionRequest invalidRequest = new SessionController.CreateSessionRequest(
                null, // Missing customerId
                SessionType.VIDEO,
                "WEB"
        );

        mockMvc.perform(post("/api/v1/sessions")
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .header("X-Tenant-Id", tenantUuid.toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"));

        verify(createCustomerSessionUseCase, never()).createSession(any());
    }

    @Test
    void shouldRetrieveSessionById() throws Exception {
        UUID sessionId = UUID.randomUUID();
        UUID customerId = UUID.randomUUID();

        EngagementSession mockSession = new EngagementSession(
                new SessionId(sessionId),
                tenantId,
                customerId,
                SessionType.VIDEO,
                "room-123",
                "WEB",
                "system",
                "corr-123"
        );

        when(getEngagementSessionUseCase.getSession(any(TenantId.class), any(SessionId.class))).thenReturn(mockSession);

        mockMvc.perform(get("/api/v1/sessions/" + sessionId)
                        .header("X-Tenant-Id", tenantUuid.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(sessionId.toString()))
                .andExpect(jsonPath("$.tenantId").value(tenantUuid.toString()));

        verify(getEngagementSessionUseCase, times(1)).getSession(any(), any());
    }
}
