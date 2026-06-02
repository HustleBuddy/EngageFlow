package com.cx.summary.application.port.in;

import com.cx.summary.domain.Summary;
import java.util.UUID;

public interface GenerateSummaryUseCase {
    Summary generateSummary(UUID sessionId);
}
