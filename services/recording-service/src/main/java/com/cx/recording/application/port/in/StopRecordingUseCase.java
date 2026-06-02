package com.cx.recording.application.port.in;

import java.util.UUID;

public interface StopRecordingUseCase {
    void stopRecording(UUID sessionId);
}
