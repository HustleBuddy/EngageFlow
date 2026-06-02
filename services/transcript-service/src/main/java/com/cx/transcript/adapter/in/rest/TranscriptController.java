package com.cx.transcript.adapter.in.rest;

import com.cx.transcript.application.port.in.GetTranscriptUseCase;
import com.cx.transcript.application.port.in.IngestTranscriptEventUseCase;
import com.cx.transcript.domain.SpeakerType;
import com.cx.transcript.domain.TranscriptSegment;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1")
public class TranscriptController {
    private final IngestTranscriptEventUseCase ingestTranscriptEventUseCase;
    private final GetTranscriptUseCase getTranscriptUseCase;

    public TranscriptController(
            IngestTranscriptEventUseCase ingestTranscriptEventUseCase,
            GetTranscriptUseCase getTranscriptUseCase) {
        this.ingestTranscriptEventUseCase = ingestTranscriptEventUseCase;
        this.getTranscriptUseCase = getTranscriptUseCase;
    }

    @PostMapping("/transcripts/events")
    public ResponseEntity<Void> ingestSegment(@Valid @RequestBody IngestSegmentRequestDto request) {
        ingestTranscriptEventUseCase.ingestSegment(
                request.sessionId(),
                SpeakerType.valueOf(request.speaker().toUpperCase()),
                request.text(),
                request.startTime(),
                request.endTime(),
                request.confidence()
        );
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @GetMapping("/sessions/{id}/transcript")
    public ResponseEntity<List<TranscriptSegmentResponseDto>> getTranscript(@PathVariable("id") UUID sessionId) {
        List<TranscriptSegmentResponseDto> segments = getTranscriptUseCase.getTranscript(sessionId)
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
        return ResponseEntity.ok(segments);
    }

    private TranscriptSegmentResponseDto toDto(TranscriptSegment domain) {
        return new TranscriptSegmentResponseDto(
                domain.getId(),
                domain.getTenantId().value(),
                domain.getSessionId(),
                domain.getSpeaker().name(),
                domain.getText(),
                domain.getStartTime(),
                domain.getEndTime(),
                domain.getConfidence(),
                domain.getCreatedAt()
        );
    }

    public record IngestSegmentRequestDto(
            @NotNull(message = "Session ID is required")
            UUID sessionId,
            
            @NotBlank(message = "Speaker type is required")
            String speaker,
            
            @NotBlank(message = "Text segment content is required")
            String text,
            
            @NotNull(message = "Start time is required")
            Double startTime,
            
            @NotNull(message = "End time is required")
            Double endTime,
            
            @NotNull(message = "Confidence score is required")
            Double confidence
    ) {}

    public record TranscriptSegmentResponseDto(
            UUID id,
            UUID tenantId,
            UUID sessionId,
            String speaker,
            String text,
            double startTime,
            double endTime,
            double confidence,
            Instant createdAt
    ) {}
}
