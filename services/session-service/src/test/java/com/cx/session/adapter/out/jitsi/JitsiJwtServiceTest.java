package com.cx.session.adapter.out.jitsi;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class JitsiJwtServiceTest {

    private JitsiJwtService jitsiJwtService;
    private final String domain = "meet.engageflow.com";
    private final String appId = "test-app-id";
    // Must be at least 256 bits (32 bytes) long
    private final String appSecret = "test-secret-key-must-be-very-long-for-hmac-sha-256";
    private Key signingKey;

    @BeforeEach
    void setUp() {
        jitsiJwtService = new JitsiJwtService(domain, appId, appSecret);
        signingKey = Keys.hmacShaKeyFor(appSecret.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void shouldGenerateValidTokenForAgent() {
        String roomName = "meet-test-room";
        String participantId = UUID.randomUUID().toString();
        String displayName = "Sarah Agent";
        String tenantId = UUID.randomUUID().toString();

        String token = jitsiJwtService.generateToken(roomName, participantId, displayName, "agent@test.com", tenantId, true);

        assertNotNull(token);

        // Decode and verify the claims
        Claims claims = Jwts.parserBuilder()
                .setSigningKey(signingKey)
                .build()
                .parseClaimsJws(token)
                .getBody();

        assertEquals(appId, claims.getIssuer());
        assertEquals(domain, claims.getSubject());
        assertEquals("jitsi-meet", claims.getAudience());
        assertEquals(roomName, claims.get("room"));

        // Extract nested context map
        @SuppressWarnings("unchecked")
        Map<String, Object> context = (Map<String, Object>) claims.get("context");
        assertNotNull(context);
        assertEquals(tenantId, context.get("group"));

        @SuppressWarnings("unchecked")
        Map<String, Object> user = (Map<String, Object>) context.get("user");
        assertNotNull(user);
        assertEquals(participantId, user.get("id"));
        assertEquals(displayName, user.get("name"));
        assertEquals("agent@test.com", user.get("email"));

        @SuppressWarnings("unchecked")
        Map<String, Object> features = (Map<String, Object>) context.get("features");
        assertNotNull(features);
        assertEquals(true, features.get("moderator"));
        assertEquals(true, features.get("recording"));
        assertEquals(true, features.get("transcription"));
        assertEquals(true, features.get("screen-sharing"));
        assertEquals(true, features.get("lobby-bypass"));
    }

    @Test
    void shouldGenerateValidTokenForCustomerWithoutModeratorRights() {
        String roomName = "meet-test-room";
        String participantId = UUID.randomUUID().toString();
        String displayName = "John Customer";
        String tenantId = UUID.randomUUID().toString();

        String token = jitsiJwtService.generateToken(roomName, participantId, displayName, null, tenantId, false);

        assertNotNull(token);

        Claims claims = Jwts.parserBuilder()
                .setSigningKey(signingKey)
                .build()
                .parseClaimsJws(token)
                .getBody();

        @SuppressWarnings("unchecked")
        Map<String, Object> context = (Map<String, Object>) claims.get("context");
        @SuppressWarnings("unchecked")
        Map<String, Object> features = (Map<String, Object>) context.get("features");
        
        assertNotNull(features);
        assertEquals(false, features.get("moderator"));
        assertEquals(false, features.get("recording"));
        assertEquals(false, features.get("transcription"));
        assertEquals(true, features.get("screen-sharing"));
        assertEquals(true, features.get("lobby-bypass"));
    }
}
