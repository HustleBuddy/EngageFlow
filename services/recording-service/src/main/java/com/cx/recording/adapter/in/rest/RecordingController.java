package com.cx.recording.adapter.in.rest;

import com.cx.recording.application.port.in.GetRecordingsUseCase;
import com.cx.recording.application.port.in.StartRecordingUseCase;
import com.cx.recording.application.port.in.StopRecordingUseCase;
import com.cx.recording.domain.Recording;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/sessions/{id}")
public class RecordingController {
    private final StartRecordingUseCase startRecordingUseCase;
    private final StopRecordingUseCase stopRecordingUseCase;
    private final GetRecordingsUseCase getRecordingsUseCase;

    public RecordingController(
            StartRecordingUseCase startRecordingUseCase,
            StopRecordingUseCase stopRecordingUseCase,
            GetRecordingsUseCase getRecordingsUseCase) {
        this.startRecordingUseCase = startRecordingUseCase;
        this.stopRecordingUseCase = stopRecordingUseCase;
        this.getRecordingsUseCase = getRecordingsUseCase;
    }

    @PostMapping("/recording/start")
    public ResponseEntity<Void> startRecording(@PathVariable("id") UUID sessionId) {
        startRecordingUseCase.startRecording(sessionId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).build();
    }

    @PostMapping("/recording/stop")
    public ResponseEntity<Void> stopRecording(@PathVariable("id") UUID sessionId) {
        stopRecordingUseCase.stopRecording(sessionId);
        return ResponseEntity.status(HttpStatus.ACCEPTED).build();
    }

    @GetMapping("/recordings")
    public ResponseEntity<RecordingResponseDto> getRecording(@PathVariable("id") UUID sessionId) {
        return getRecordingsUseCase.getRecording(sessionId)
                .map(recording -> ResponseEntity.ok(toDto(recording)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND).build());
    }

    private RecordingResponseDto toDto(Recording domain) {
        return new RecordingResponseDto(
                domain.getId().value(),
                domain.getTenantId().value(),
                domain.getSessionId(),
                domain.getRecordingUrl(),
                domain.getDuration(),
                domain.getStatus().name(),
                domain.getCreatedAt(),
                domain.getUpdatedAt()
        );
    }

    public record RecordingResponseDto(
            UUID id,
            UUID tenantId,
            UUID sessionId,
            String recordingUrl,
            int duration,
            String status,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
