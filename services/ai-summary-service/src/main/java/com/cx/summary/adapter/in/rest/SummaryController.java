package com.cx.summary.adapter.in.rest;

import com.cx.summary.application.port.in.GenerateSummaryUseCase;
import com.cx.summary.application.port.in.GetSummaryUseCase;
import com.cx.summary.domain.Summary;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/sessions/{id}/summary")
public class SummaryController {
    private final GenerateSummaryUseCase generateSummaryUseCase;
    private final GetSummaryUseCase getSummaryUseCase;

    public SummaryController(GenerateSummaryUseCase generateSummaryUseCase, GetSummaryUseCase getSummaryUseCase) {
        this.generateSummaryUseCase = generateSummaryUseCase;
        this.getSummaryUseCase = getSummaryUseCase;
    }

    @PostMapping("/generate")
    public ResponseEntity<SummaryResponseDto> generateSummary(@PathVariable("id") UUID sessionId) {
        Summary summary = generateSummaryUseCase.generateSummary(sessionId);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(summary));
    }

    @GetMapping
    public ResponseEntity<SummaryResponseDto> getSummary(@PathVariable("id") UUID sessionId) {
        return getSummaryUseCase.getSummary(sessionId)
                .map(summary -> ResponseEntity.ok(toDto(summary)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }

    private SummaryResponseDto toDto(Summary domain) {
        return new SummaryResponseDto(
                domain.getId(),
                domain.getTenantId().value(),
                domain.getSessionId(),
                domain.getSummaryText(),
                domain.getCustomerIssue(),
                domain.getSentiment().name(),
                domain.getActionItems(),
                domain.isFollowUpRequired(),
                domain.getCreatedAt(),
                domain.getUpdatedAt()
        );
    }

    public record SummaryResponseDto(
            UUID id,
            UUID tenantId,
            UUID sessionId,
            String summary,
            String customerIssue,
            String sentiment,
            List<String> actionItems,
            boolean followUpRequired,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
