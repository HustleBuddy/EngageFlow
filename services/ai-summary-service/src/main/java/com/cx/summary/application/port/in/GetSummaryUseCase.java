package com.cx.summary.application.port.in;

import com.cx.summary.domain.Summary;
import java.util.Optional;
import java.util.UUID;

public interface GetSummaryUseCase {
    Optional<Summary> getSummary(UUID sessionId);
}
