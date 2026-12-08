package com.cx.auth.domain.port.out;

import com.cx.auth.domain.model.Tenant;
import java.util.Optional;
import java.util.UUID;

public interface TenantRepositoryPort {
    Tenant save(Tenant tenant);
    Optional<Tenant> findById(UUID id);
}
