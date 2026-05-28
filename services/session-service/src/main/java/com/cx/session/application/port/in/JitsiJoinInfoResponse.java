package com.cx.session.application.port.in;

/**
 * Output DTO representing Jitsi credentials returned to the client application.
 */
public record JitsiJoinInfoResponse(
        String domain,
        String roomName,
        String jwt,
        String displayName,
        String participantRole
) {}
