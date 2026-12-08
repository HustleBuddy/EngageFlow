package com.cx.summary.adapter.out.persistence;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.cx.shared.kernel.TenantId;
import com.cx.summary.application.port.out.SummaryRepositoryPort;
import com.cx.summary.domain.Summary;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class SummaryPersistenceAdapter implements SummaryRepositoryPort {
    private final JpaSummaryRepository repository;
    private final ObjectMapper objectMapper;

    public SummaryPersistenceAdapter(JpaSummaryRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Override
    public Summary save(Summary summary) {
        SummaryEntity entity = toEntity(summary);
        SummaryEntity saved = repository.save(entity);
        return toDomain(saved);
    }

    @Override
    public Optional<Summary> findByTenantIdAndSessionId(TenantId tenantId, UUID sessionId) {
        return repository.findByTenantIdAndSessionId(tenantId.value(), sessionId)
                .map(this::toDomain);
    }

    private SummaryEntity toEntity(Summary domain) {
        String serializedActionItems;
        try {
            serializedActionItems = objectMapper.writeValueAsString(domain.getActionItems());
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Failed to serialize action items array to JSON string", e);
        }

        return new SummaryEntity(
                domain.getId(),
                domain.getTenantId().value(),
                domain.getSessionId(),
                domain.getSummaryText(),
                domain.getCustomerIssue(),
                domain.getSentiment(),
                serializedActionItems,
                domain.isFollowUpRequired(),
                domain.getCreatedAt(),
                domain.getUpdatedAt()
        );
    }

    @SuppressWarnings("unchecked")
    private Summary toDomain(SummaryEntity entity) {
        List<String> actionItems;
        try {
            actionItems = objectMapper.readValue(entity.getActionItems(), List.class);
        } catch (IOException e) {
            actionItems = new ArrayList<>();
        }

        return new Summary(
                entity.getId(),
                new TenantId(entity.getTenantId()),
                entity.getSessionId(),
                entity.getSummary(),
                entity.getCustomerIssue(),
                entity.getSentiment(),
                actionItems,
                entity.isFollowUpRequired(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
