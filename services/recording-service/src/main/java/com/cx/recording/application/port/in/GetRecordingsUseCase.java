package com.cx.recording.application.port.in;

import com.cx.recording.domain.Recording;
import java.util.Optional;
import java.util.UUID;

public interface GetRecordingsUseCase {
    Optional<Recording> getRecording(UUID sessionId);
}
