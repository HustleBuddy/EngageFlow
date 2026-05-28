package com.cx.session.application.command;

import com.cx.session.domain.SessionType;
import com.cx.shared.kernel.TenantId;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record CreateCustomerSessionCommand(
        @NotNull TenantId tenantId,
        @NotNull UUID customerId,
        @NotNull SessionType sessionType,
        @NotBlank String channel,
        @NotBlank String idempotencyKey
) {}
