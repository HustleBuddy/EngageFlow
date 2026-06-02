package com.cx.recording.application.port.in;

import java.util.UUID;

public interface StartRecordingUseCase {
    void startRecording(UUID sessionId);
}
