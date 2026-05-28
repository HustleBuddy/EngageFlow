package com.cx.auth.domain.port.in;

import com.cx.auth.domain.model.Role;
import com.cx.auth.domain.model.User;
import java.util.UUID;

public interface RegisterUserUseCase {
    User register(RegisterCommand command);

    record RegisterCommand(
            UUID tenantId,
            String username,
            String password,
            String email,
            Role role
    ) {}
}
