package com.cx.recording.application.port.out;

import java.util.UUID;

public interface StoragePort {
    String uploadRecording(UUID sessionId, byte[] data, String fileName);
    String generatePresignedUrl(String objectKey);
}
