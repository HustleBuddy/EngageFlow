package com.cx.summary.application.usecase;

import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import com.cx.summary.application.port.in.GenerateSummaryUseCase;
import com.cx.summary.application.port.out.LlmPort;
import com.cx.summary.application.port.out.SummaryRepositoryPort;
import com.cx.summary.domain.Summary;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Transactional
public class GenerateSummaryService implements GenerateSummaryUseCase {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(GenerateSummaryService.class);
    private final SummaryRepositoryPort repositoryPort;
    private final LlmPort llmPort;
    private final org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate;

    public GenerateSummaryService(SummaryRepositoryPort repositoryPort, LlmPort llmPort, org.springframework.kafka.core.KafkaOperations<String, Object> kafkaTemplate) {
        this.repositoryPort = repositoryPort;
        this.llmPort = llmPort;
        this.kafkaTemplate = kafkaTemplate;
    }

    @Override
    public Summary generateSummary(UUID sessionId) {
        TenantId tenantId = TenantContext.requireTenantId();

        // Check if unique summary already exists for session to avoid duplicates
        return repositoryPort.findByTenantIdAndSessionId(tenantId, sessionId)
                .orElseGet(() -> {
                    // Simulate loaded finalized transcript text for the session
                    String simulatedTranscriptText = 
                            "CUSTOMER: Hi, I need to check the premium travel benefits for my family Gold plan. " +
                            "AGENT: I can help! Gold plan includes global emergency medical up to $50,000. " +
                            "CUSTOMER: That is great, does it cover dental? " +
                            "AGENT: No, dental requires a separate global wellness rider.";

                    // Analyze transcript using LLM schema mapping
                    Summary summary = llmPort.analyzeTranscript(tenantId, sessionId, simulatedTranscriptText);
                    
                    Summary saved = repositoryPort.save(summary);

                    // Broadcast summary.generated event
                    try {
                        com.cx.shared.events.SummaryGeneratedEvent payload = new com.cx.shared.events.SummaryGeneratedEvent(
                                saved.getId(),
                                saved.getSessionId(),
                                saved.getTenantId().value(),
                                saved.getSentiment().name(),
                                saved.getActionItems()
                        );
                        com.cx.shared.events.EventEnvelope<com.cx.shared.events.SummaryGeneratedEvent> envelope = com.cx.shared.events.EventEnvelope.create(
                                "summary.generated",
                                1,
                                saved.getTenantId().value(),
                                UUID.randomUUID(),
                                UUID.randomUUID(),
                                "ai-summary-service",
                                payload
                        );
                        kafkaTemplate.send("engageflow.summary.lifecycle", saved.getTenantId().value().toString(), envelope);
                        log.info("Broadcasted summary.generated event for summary: {}", saved.getId());
                    } catch (Exception e) {
                        log.error("Failed to broadcast summary.generated event: {}", e.getMessage(), e);
                    }

                    return saved;
                });
    }
}
