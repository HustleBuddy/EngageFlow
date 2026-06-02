package com.cx.transcript.application.usecase;

import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import com.cx.transcript.application.port.in.GetTranscriptUseCase;
import com.cx.transcript.application.port.out.TranscriptRepositoryPort;
import com.cx.transcript.domain.TranscriptSegment;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;

@Transactional(readOnly = true)
public class GetTranscriptService implements GetTranscriptUseCase {
    private final TranscriptRepositoryPort repositoryPort;

    public GetTranscriptService(TranscriptRepositoryPort repositoryPort) {
        this.repositoryPort = repositoryPort;
    }

    @Override
    public List<TranscriptSegment> getTranscript(UUID sessionId) {
        TenantId tenantId = TenantContext.requireTenantId();
        return repositoryPort.findByTenantIdAndSessionIdOrderByStartTimeAsc(tenantId, sessionId);
    }
}
