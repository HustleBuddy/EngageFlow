package com.cx.analytics.adapter.in.rest;

import com.cx.analytics.application.port.in.GetMetricsUseCase;
import com.cx.analytics.domain.TenantMetrics;
import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import java.util.UUID;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AnalyticsController.class)
class AnalyticsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private GetMetricsUseCase getMetricsUseCase;

    private UUID tenantUuid;
    private TenantId tenantId;

    @BeforeEach
    void setUp() {
        tenantUuid = UUID.randomUUID();
        tenantId = new TenantId(tenantUuid);
        TenantContext.setTenantId(tenantId);
    }

    @AfterEach
    void tearDown() {
        TenantContext.clear();
    }

    @Test
    void shouldReturnTenantMetrics() throws Exception {
        TenantMetrics mockMetrics = new TenantMetrics(
                tenantId,
                10L,
                8L,
                1200L,
                7L,
                7L,
                6L,
                java.time.Instant.now()
        );

        when(getMetricsUseCase.getMetricsForTenant(any(TenantId.class))).thenReturn(mockMetrics);

        mockMvc.perform(get("/api/v1/analytics/kpis")
                        .header("X-Tenant-Id", tenantUuid.toString())
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tenantId").value(tenantUuid.toString()))
                .andExpect(jsonPath("$.totalSessions").value(10))
                .andExpect(jsonPath("$.completedSessions").value(8))
                .andExpect(jsonPath("$.totalDuration").value(1200))
                .andExpect(jsonPath("$.recordingSuccessCount").value(7))
                .andExpect(jsonPath("$.transcriptCoverageCount").value(7))
                .andExpect(jsonPath("$.summaryGenerationCount").value(6));

        verify(getMetricsUseCase, times(1)).getMetricsForTenant(any());
    }
}
