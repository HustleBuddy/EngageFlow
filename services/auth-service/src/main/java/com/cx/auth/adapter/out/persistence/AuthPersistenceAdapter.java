package com.cx.auth.adapter.out.persistence;

import com.cx.auth.domain.model.RefreshToken;
import com.cx.auth.domain.model.Tenant;
import com.cx.auth.domain.model.User;
import com.cx.auth.domain.port.out.RefreshTokenRepositoryPort;
import com.cx.auth.domain.port.out.TenantRepositoryPort;
import com.cx.auth.domain.port.out.UserRepositoryPort;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class AuthPersistenceAdapter implements TenantRepositoryPort, UserRepositoryPort, RefreshTokenRepositoryPort {

    private final JpaTenantRepository tenantRepository;
    private final JpaUserRepository userRepository;
    private final JpaRefreshTokenRepository refreshTokenRepository;

    public AuthPersistenceAdapter(JpaTenantRepository tenantRepository,
                                  JpaUserRepository userRepository,
                                  JpaRefreshTokenRepository refreshTokenRepository) {
        this.tenantRepository = tenantRepository;
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
    }

    // Tenant Repository Port Implementation
    @Override
    @Transactional
    public Tenant save(Tenant tenant) {
        TenantEntity entity = toEntity(tenant);
        TenantEntity saved = tenantRepository.save(entity);
        return toDomain(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Tenant> findById(UUID id) {
        return tenantRepository.findById(id).map(this::toDomain);
    }

    // User Repository Port Implementation
    @Override
    @Transactional
    public User save(User user) {
        UserEntity entity = toEntity(user);
        UserEntity saved = userRepository.save(entity);
        return toDomain(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<User> findById(UUID tenantId, UUID id) {
        return userRepository.findByTenantIdAndId(tenantId, id).map(this::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<User> findByUsername(UUID tenantId, String username) {
        return userRepository.findByTenantIdAndUsername(tenantId, username).map(this::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<User> findByEmail(UUID tenantId, String email) {
        return userRepository.findByTenantIdAndEmail(tenantId, email).map(this::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByUsername(UUID tenantId, String username) {
        return userRepository.existsByTenantIdAndUsername(tenantId, username);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByEmail(UUID tenantId, String email) {
        return userRepository.existsByTenantIdAndEmail(tenantId, email);
    }

    @Override
    @Transactional(readOnly = true)
    public List<User> findByUserIdAndTenantId(UUID userId, UUID tenantId) {
        return userRepository.findByIdAndTenantId(userId, tenantId).stream()
                .map(this::toDomain)
                .collect(Collectors.toList());
    }

    // Refresh Token Repository Port Implementation
    @Override
    @Transactional
    public RefreshToken save(RefreshToken refreshToken) {
        RefreshTokenEntity entity = toEntity(refreshToken);
        RefreshTokenEntity saved = refreshTokenRepository.save(entity);
        return toDomain(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<RefreshToken> findByToken(String token) {
        return refreshTokenRepository.findByToken(token).map(this::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RefreshToken> findActiveTokensByUserId(UUID userId) {
        return refreshTokenRepository.findByUserIdAndRevoked(userId, false).stream()
                .map(this::toDomain)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void revokeAllTokensForUser(UUID userId) {
        refreshTokenRepository.revokeAllTokensForUser(userId);
    }

    // Mappings: Tenant
    private TenantEntity toEntity(Tenant tenant) {
        TenantEntity entity = new TenantEntity();
        entity.setId(tenant.getId());
        entity.setName(tenant.getName());
        entity.setStatus(tenant.getStatus());
        entity.setCreatedAt(tenant.getCreatedAt());
        entity.setUpdatedAt(tenant.getUpdatedAt());
        return entity;
    }

    private Tenant toDomain(TenantEntity entity) {
        return new Tenant(
                entity.getId(),
                entity.getName(),
                entity.getStatus(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    // Mappings: User
    private UserEntity toEntity(User user) {
        UserEntity entity = new UserEntity();
        entity.setId(user.getId());
        entity.setTenantId(user.getTenantId());
        entity.setUsername(user.getUsername());
        entity.setPasswordHash(user.getPasswordHash());
        entity.setEmail(user.getEmail());
        entity.setRole(user.getRole());
        entity.setStatus(user.getStatus());
        entity.setCreatedAt(user.getCreatedAt());
        entity.setUpdatedAt(user.getUpdatedAt());
        return entity;
    }

    private User toDomain(UserEntity entity) {
        return new User(
                entity.getId(),
                entity.getTenantId(),
                entity.getUsername(),
                entity.getPasswordHash(),
                entity.getEmail(),
                entity.getRole(),
                entity.getStatus(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    // Mappings: Refresh Token
    private RefreshTokenEntity toEntity(RefreshToken token) {
        RefreshTokenEntity entity = new RefreshTokenEntity();
        entity.setId(token.getId());
        entity.setTenantId(token.getTenantId());
        entity.setUserId(token.getUserId());
        entity.setToken(token.getToken());
        entity.setExpiryDate(token.getExpiryDate());
        entity.setRevoked(token.isRevoked());
        entity.setReplacedByToken(token.getReplacedByToken());
        entity.setCreatedAt(token.getCreatedAt());
        return entity;
    }

    private RefreshToken toDomain(RefreshTokenEntity entity) {
        return new RefreshToken(
                entity.getId(),
                entity.getTenantId(),
                entity.getUserId(),
                entity.getToken(),
                entity.getExpiryDate(),
                entity.isRevoked(),
                entity.getReplacedByToken(),
                entity.getCreatedAt()
        );
    }
}
