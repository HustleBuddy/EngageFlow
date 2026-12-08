package com.cx.auth.domain.port.out;

import com.cx.auth.domain.model.User;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepositoryPort {
    User save(User user);
    Optional<User> findById(UUID tenantId, UUID id);
    Optional<User> findByUsername(UUID tenantId, String username);
    Optional<User> findByEmail(UUID tenantId, String email);
    boolean existsByUsername(UUID tenantId, String username);
    boolean existsByEmail(UUID tenantId, String email);
    List<User> findByUserIdAndTenantId(UUID userId, UUID tenantId);
}
