package com.cx.transcript.application.usecase;

import com.cx.shared.kernel.TenantContext;
import com.cx.shared.kernel.TenantId;
import com.cx.transcript.application.port.in.IngestTranscriptEventUseCase;
import com.cx.transcript.application.port.out.TranscriptRepositoryPort;
import com.cx.transcript.domain.SpeakerType;
import com.cx.transcript.domain.TranscriptSegment;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Transactional
public class IngestTranscriptEventService implements IngestTranscriptEventUseCase {
    private final TranscriptRepositoryPort repositoryPort;

    public IngestTranscriptEventService(TranscriptRepositoryPort repositoryPort) {
        this.repositoryPort = repositoryPort;
    }

    @Override
    public void ingestSegment(UUID sessionId, SpeakerType speaker, String text, double startTime, double endTime, double confidence) {
        TenantId tenantId = TenantContext.requireTenantId();

        TranscriptSegment segment = TranscriptSegment.createNew(
                tenantId,
                sessionId,
                speaker,
                text,
                startTime,
                endTime,
                confidence
        );

        repositoryPort.save(segment);
    }
}
