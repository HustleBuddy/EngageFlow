package com.cx.auth.application.usecase;

import com.cx.auth.domain.exception.TenantNotFoundException;
import com.cx.auth.domain.exception.TenantSuspendedException;
import com.cx.auth.domain.model.Tenant;
import com.cx.auth.domain.model.User;
import com.cx.auth.domain.port.in.RegisterUserUseCase;
import com.cx.auth.domain.port.out.TenantRepositoryPort;
import com.cx.auth.domain.port.out.UserRepositoryPort;
import com.cx.shared.kernel.exception.ConflictException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.UUID;

public class RegisterUserService implements RegisterUserUseCase {
    private static final Logger log = LoggerFactory.getLogger(RegisterUserService.class);

    private final UserRepositoryPort userRepository;
    private final TenantRepositoryPort tenantRepository;
    private final PasswordEncoder passwordEncoder;

    public RegisterUserService(UserRepositoryPort userRepository,
                               TenantRepositoryPort tenantRepository,
                               PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public User register(RegisterCommand command) {
        log.info("Attempting to register user: {} under tenant: {}", command.username(), command.tenantId());

        // 1. Verify tenant exists and is active
        Tenant tenant = tenantRepository.findById(command.tenantId())
                .orElseThrow(() -> new TenantNotFoundException(command.tenantId()));

        if (!tenant.isActive()) {
            log.warn("Registration rejected: Tenant {} is suspended", command.tenantId());
            throw new TenantSuspendedException(command.tenantId());
        }

        // 2. Validate composite uniqueness of username per tenant
        if (userRepository.existsByUsername(command.tenantId(), command.username())) {
            log.warn("Registration rejected: Username {} already exists in tenant {}", command.username(), command.tenantId());
            throw new ConflictException(String.format("Username '%s' is already registered in this tenant", command.username()));
        }

        // 3. Validate composite uniqueness of email per tenant
        if (userRepository.existsByEmail(command.tenantId(), command.email())) {
            log.warn("Registration rejected: Email {} already exists in tenant {}", command.email(), command.tenantId());
            throw new ConflictException(String.format("Email '%s' is already registered in this tenant", command.email()));
        }

        // 4. Securely hash password and persist user
        String hashedPw = passwordEncoder.encode(command.password());
        User user = new User(
                UUID.randomUUID(),
                command.tenantId(),
                command.username(),
                hashedPw,
                command.email(),
                command.role()
        );

        User savedUser = userRepository.save(user);
        log.info("Successfully registered user: {} (ID: {}) in tenant: {}", savedUser.getUsername(), savedUser.getId(), savedUser.getTenantId());
        return savedUser;
    }
}
