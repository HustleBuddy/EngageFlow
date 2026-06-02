package com.cx.recording.domain;

import java.util.Objects;
import java.util.UUID;

public record RecordingId(UUID value) {
    public RecordingId {
        Objects.requireNonNull(value, "Recording ID value cannot be null");
    }

    public static RecordingId generate() {
        return new RecordingId(UUID.randomUUID());
    }

    public static RecordingId fromString(String uuidStr) {
        return new RecordingId(UUID.fromString(uuidStr));
    }

    @Override
    public String toString() {
        return value.toString();
    }
}
