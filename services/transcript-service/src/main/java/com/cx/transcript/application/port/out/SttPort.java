package com.cx.transcript.application.port.out;

import java.util.UUID;

public interface SttPort {
    void streamAudio(UUID sessionId, byte[] pcmData);
}
