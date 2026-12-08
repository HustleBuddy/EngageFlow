package com.cx.transcript.application.port.out;

import com.cx.transcript.domain.TranscriptSegment;
import com.cx.shared.kernel.TenantId;
import java.util.List;
import java.util.UUID;

public interface TranscriptRepositoryPort {
    TranscriptSegment save(TranscriptSegment segment);
    List<TranscriptSegment> findByTenantIdAndSessionIdOrderByStartTimeAsc(TenantId tenantId, UUID sessionId);
}
