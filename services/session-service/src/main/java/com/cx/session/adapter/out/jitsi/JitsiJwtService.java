package com.cx.session.adapter.out.jitsi;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

/**
 * Service responsible for generating secure JSON Web Tokens (JWT) for Jitsi Meet.
 *
 * Implements Jitsi's standard token structure (Prosody mod_auth_token format).
 * Assigns privileges dynamically based on the participant's platform role:
 * - Agents/Supervisors get moderator status, screen sharing, recording, transcription.
 * - Customers/Bots get standard participant status (no moderator privileges).
 */
@Service
public class JitsiJwtService {
    private static final Logger log = LoggerFactory.getLogger(JitsiJwtService.class);

    private final String domain;
    private final String appId;
    private final Key signingKey;

    public JitsiJwtService(
            @Value("${app.jitsi.domain:meet.jit.si}") String domain,
            @Value("${app.jitsi.app-id:engageflow-app-id}") String appId,
            @Value("${app.jitsi.app-secret:engageflow-jitsi-secret-key-must-be-very-long-for-hmac}") String appSecret) {
        this.domain = Objects.requireNonNull(domain, "Jitsi domain must not be null");
        this.appId = Objects.requireNonNull(appId, "Jitsi App ID must not be null");
        Objects.requireNonNull(appSecret, "Jitsi App Secret must not be null");
        
        // Convert secret string to cryptographic key
        this.signingKey = Keys.hmacShaKeyFor(appSecret.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * Generates a signed Jitsi JWT.
     *
     * @param roomName      Secure opaque room identifier.
     * @param participantId Platform-specific UUID of the participant.
     * @param displayName   Visual display name of the participant.
     * @param email         Optional participant email.
     * @param tenantId      The isolating Tenant ID of the session.
     * @param isModerator   True if participant is a moderator (Agent/Supervisor).
     * @return Signed compact JWT token.
     */
    public String generateToken(
            String roomName,
            String participantId,
            String displayName,
            String email,
            String tenantId,
            boolean isModerator) {

        Date now = new Date();
        // Token expires in 1 hour
        Date expiryDate = new Date(now.getTime() + 3600 * 1000);

        // User Context Info
        Map<String, Object> userContext = new HashMap<>();
        userContext.put("id", participantId);
        userContext.put("name", displayName);
        if (email != null && !email.isBlank()) {
            userContext.put("email", email);
        }

        // Feature Privileges Structure
        Map<String, Object> featuresContext = new HashMap<>();
        featuresContext.put("livestreaming", false);
        featuresContext.put("recording", isModerator);
        featuresContext.put("transcription", isModerator);
        featuresContext.put("screen-sharing", true);
        featuresContext.put("lobby-bypass", true);
        featuresContext.put("moderator", isModerator);

        // Combine into context wrapper
        Map<String, Object> context = new HashMap<>();
        context.put("user", userContext);
        context.put("group", tenantId);
        context.put("features", featuresContext);

        log.info("Generating secure Jitsi token. Tenant: {}, Room: {}, Participant: {}, Moderator: {}",
                tenantId, roomName, participantId, isModerator);

        return Jwts.builder()
                .setHeaderParam("kid", appId)
                .setIssuer(appId)
                .setSubject(domain)
                .setAudience("jitsi-meet")
                .claim("room", roomName)
                .claim("context", context)
                .setIssuedAt(now)
                .setExpiration(expiryDate)
                .signWith(signingKey)
                .compact();
    }

    public String getDomain() {
        return domain;
    }
}
