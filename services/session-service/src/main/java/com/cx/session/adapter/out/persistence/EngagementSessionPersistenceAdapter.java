package com.cx.session.adapter.out.persistence;

import com.cx.session.application.port.out.EngagementSessionRepositoryPort;
import com.cx.session.domain.*;
import com.cx.shared.kernel.TenantId;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class EngagementSessionPersistenceAdapter implements EngagementSessionRepositoryPort {

    private final JpaEngagementSessionRepository repository;

    public EngagementSessionPersistenceAdapter(JpaEngagementSessionRepository repository) {
        this.repository = repository;
    }

    @Override
    public EngagementSession save(EngagementSession session) {
        Optional<EngagementSessionEntity> existingOpt = repository.findById(session.getId().value());
        EngagementSessionEntity entity;
        if (existingOpt.isPresent()) {
            entity = existingOpt.get();
            updateEntityFromDomain(entity, session);
        } else {
            entity = mapToEntity(session);
        }
        EngagementSessionEntity saved = repository.save(entity);
        return mapToDomain(saved);
    }

    @Override
    public Optional<EngagementSession> findById(TenantId tenantId, SessionId id) {
        return repository.findByTenantIdAndId(tenantId.value(), id.value())
                .map(this::mapToDomain);
    }

    private void updateEntityFromDomain(EngagementSessionEntity entity, EngagementSession domain) {
        entity.setTenantId(domain.getTenantId().value());
        entity.setCustomerId(domain.getCustomerId());
        entity.setSessionType(domain.getSessionType());
        entity.setRoomId(domain.getRoomId());
        entity.setStatus(domain.getStatus());
        entity.setChannel(domain.getChannel());
        entity.setJitsiRoomName(domain.getJitsiRoomName());
        entity.setCreatedAt(domain.getCreatedAt());
        entity.setUpdatedAt(domain.getUpdatedAt());
        entity.setCreatedBy(domain.getCreatedBy());
        entity.setUpdatedBy(domain.getUpdatedBy());
        entity.setCorrelationId(domain.getCorrelationId());

        // Update participants in-place to avoid orphan removal and version mismatch issues
        entity.getParticipants().clear();
        if (domain.getParticipants() != null) {
            for (SessionParticipant p : domain.getParticipants()) {
                EngagementSessionParticipantEntity pe = new EngagementSessionParticipantEntity();
                pe.setId(p.getId());
                pe.setTenantId(p.getTenantId().value());
                pe.setParticipantId(p.getParticipantId());
                pe.setRole(p.getRole());
                pe.setJoinedAt(p.getJoinedAt());
                pe.setLeftAt(p.getLeftAt());
                pe.setSession(entity);
                entity.addParticipantEntity(pe);
            }
        }
    }

    private EngagementSessionEntity mapToEntity(EngagementSession domain) {
        EngagementSessionEntity entity = new EngagementSessionEntity();
        entity.setId(domain.getId().value());
        updateEntityFromDomain(entity, domain);
        return entity;
    }

    private EngagementSession mapToDomain(EngagementSessionEntity entity) {
        // Reconstitute participants
        List<SessionParticipant> domainParticipants = entity.getParticipants().stream()
                .map(pe -> new SessionParticipant(
                        pe.getId(),
                        new TenantId(pe.getTenantId()),
                        pe.getParticipantId(),
                        pe.getRole(),
                        pe.getJoinedAt(),
                        pe.getLeftAt()
                ))
                .collect(Collectors.toList());

        return new EngagementSession(
                new SessionId(entity.getId()),
                new TenantId(entity.getTenantId()),
                entity.getCustomerId(),
                entity.getSessionType(),
                entity.getRoomId(),
                entity.getStatus(),
                entity.getChannel(),
                entity.getJitsiRoomName(),
                domainParticipants,
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getCreatedBy(),
                entity.getUpdatedBy(),
                entity.getCorrelationId()
        );
    }
}
