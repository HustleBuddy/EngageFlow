package com.cx.transcript.application.port.in;

import com.cx.transcript.domain.SpeakerType;
import java.util.UUID;

public interface IngestTranscriptEventUseCase {
    void ingestSegment(UUID sessionId, SpeakerType speaker, String text, double startTime, double endTime, double confidence);
}
