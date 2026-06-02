package com.cx.summary.application.usecase;

import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import com.cx.summary.application.port.in.GetSummaryUseCase;
import com.cx.summary.application.port.out.SummaryRepositoryPort;
import com.cx.summary.domain.Summary;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;
import java.util.UUID;

@Transactional(readOnly = true)
public class GetSummaryService implements GetSummaryUseCase {
    private final SummaryRepositoryPort repositoryPort;

    public GetSummaryService(SummaryRepositoryPort repositoryPort) {
        this.repositoryPort = repositoryPort;
    }

    @Override
    public Optional<Summary> getSummary(UUID sessionId) {
        TenantId tenantId = TenantContext.requireTenantId();
        return repositoryPort.findByTenantIdAndSessionId(tenantId, sessionId);
    }
}
