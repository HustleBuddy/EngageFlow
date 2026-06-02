package com.cx.transcript.application.port.in;

import com.cx.transcript.domain.TranscriptSegment;
import java.util.List;
import java.util.UUID;

public interface GetTranscriptUseCase {
    List<TranscriptSegment> getTranscript(UUID sessionId);
}
