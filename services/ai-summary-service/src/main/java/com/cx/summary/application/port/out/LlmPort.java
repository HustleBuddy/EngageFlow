package com.cx.summary.application.port.out;

import com.cx.summary.domain.Summary;
import com.cx.shared.kernel.TenantId;
import java.util.UUID;

public interface LlmPort {
    Summary analyzeTranscript(TenantId tenantId, UUID sessionId, String transcriptText);
}
