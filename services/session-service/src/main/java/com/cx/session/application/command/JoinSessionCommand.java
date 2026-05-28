package com.cx.session.application.command;

import com.cx.session.domain.ParticipantRole;
import com.cx.session.domain.SessionId;
import com.cx.shared.kernel.TenantId;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record JoinSessionCommand(
        @NotNull TenantId tenantId,
        @NotNull SessionId sessionId,
        @NotNull UUID participantId,
        @NotNull ParticipantRole role,
        @NotBlank String operator
) {}
