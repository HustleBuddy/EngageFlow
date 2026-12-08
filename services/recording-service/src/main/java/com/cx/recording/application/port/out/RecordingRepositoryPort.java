package com.cx.recording.application.port.out;

import com.cx.recording.domain.Recording;
import com.cx.shared.kernel.TenantId;
import java.util.Optional;
import java.util.UUID;

public interface RecordingRepositoryPort {
    Recording save(Recording recording);
    Optional<Recording> findByTenantIdAndSessionId(TenantId tenantId, UUID sessionId);
}
