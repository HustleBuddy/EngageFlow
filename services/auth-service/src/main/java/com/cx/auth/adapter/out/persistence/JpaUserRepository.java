package com.cx.auth.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface JpaUserRepository extends JpaRepository<UserEntity, UUID> {
    Optional<UserEntity> findByTenantIdAndId(UUID tenantId, UUID id);
    Optional<UserEntity> findByTenantIdAndUsername(UUID tenantId, String username);
    Optional<UserEntity> findByTenantIdAndEmail(UUID tenantId, String email);
    boolean existsByTenantIdAndUsername(UUID tenantId, String username);
    boolean existsByTenantIdAndEmail(UUID tenantId, String email);
    List<UserEntity> findByIdAndTenantId(UUID id, UUID tenantId);
}
