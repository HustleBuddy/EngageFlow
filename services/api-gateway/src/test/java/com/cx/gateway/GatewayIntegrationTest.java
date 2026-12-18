package com.cx.gateway;

import com.cx.shared.security.JwtTokenProvider;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.data.redis.connection.ReactiveRedisConnectionFactory;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.reactive.server.WebTestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
public class GatewayIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private ReactiveRedisConnectionFactory reactiveRedisConnectionFactory;

    @MockBean
    private RedisConnectionFactory redisConnectionFactory;

    private WebTestClient webClient;

    @BeforeEach
    public void setup() {
        webClient = WebTestClient.bindToServer()
                .baseUrl("http://localhost:" + port)
                .build();
    }

    @Test
    public void whenRequestingWhitelistedRouteWithoutToken_thenBypassesSecurity() {
        // Public/whitelisted routes like login bypass auth and attempt downstream routing.
        // Since downstream services are offline, it will fail to connect (returning 500/503), but it should NOT return 401 Unauthorized.
        webClient.post()
                .uri("/api/v1/auth/login")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().is5xxServerError(); // Route matches, but service offline -> 5xx
    }

    @Test
    public void whenRequestingProtectedRouteWithoutToken_thenReturns401Unauthorized() {
        webClient.get()
                .uri("/api/v1/sessions/active")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.error.code").isEqualTo("UNAUTHORIZED_ACCESS")
                .jsonPath("$.error.message").isEqualTo("Missing or malformed Authorization header")
                .jsonPath("$.error.correlationId").exists();
    }

    @Test
    public void whenRequestingProtectedRouteWithInvalidToken_thenReturns401Unauthorized() {
        webClient.get()
                .uri("/api/v1/sessions/active")
                .header(HttpHeaders.AUTHORIZATION, "Bearer invalid-token-sig")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.error.code").isEqualTo("UNAUTHORIZED_ACCESS")
                .jsonPath("$.error.message").isEqualTo("Invalid or expired authentication token");
    }

    @Test
    public void whenRequestingProtectedRouteWithValidToken_thenBypassesAuthAndAttemptsDownstream() {
        String token = jwtTokenProvider.generateToken("user-123", "tenant-456", List.of("ROLE_USER"), 3600000);

        webClient.get()
                .uri("/api/v1/sessions/active")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectStatus().is5xxServerError(); // Successfully bypassed security filter, but downstream service is offline -> 5xx
    }

    @Test
    public void whenRequestingAnyRoute_thenCorrelationIdIsReturnedInHeaders() {
        webClient.get()
                .uri("/api/v1/auth/login")
                .accept(MediaType.APPLICATION_JSON)
                .exchange()
                .expectHeader().exists("X-Correlation-Id");
    }

    @Test
    public void whenCorsPreflightFromVercelOrigin_thenReturns200WithAllowOrigin() {
        webClient.options()
                .uri("/api/v1/sessions")
                .header(HttpHeaders.ORIGIN, "https://engageflow-widget.vercel.app")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization,Content-Type")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "https://engageflow-widget.vercel.app");
    }
}
