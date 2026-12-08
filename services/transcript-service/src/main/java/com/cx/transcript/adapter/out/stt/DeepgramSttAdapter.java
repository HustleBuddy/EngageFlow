package com.cx.transcript.adapter.out.stt;

import com.cx.transcript.application.port.out.SttPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.util.UUID;

@Component
public class DeepgramSttAdapter implements SttPort {
    private static final Logger log = LoggerFactory.getLogger(DeepgramSttAdapter.class);

    private final String websocketUrl;
    private final String apiKey;

    public DeepgramSttAdapter(
            @Value("${deepgram.websocket-url}") String websocketUrl,
            @Value("${deepgram.api-key}") String apiKey) {
        this.websocketUrl = websocketUrl;
        this.apiKey = apiKey;
    }

    @Override
    public void streamAudio(UUID sessionId, byte[] pcmData) {
        // Scaffold connection and forward audio frames
        log.info("Streaming {} bytes of PCM audio to Deepgram WebSocket at {} for session {}", 
                pcmData.length, websocketUrl, sessionId);
        
        // In production, this initiates a client WebSocket connection containing authorization headers 
        // and pushes raw audio chunks.
    }
}
