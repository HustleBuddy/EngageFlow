package com.cx.summary.adapter.out.llm;

import com.cx.shared.kernel.TenantId;
import com.cx.summary.application.port.out.LlmPort;
import com.cx.summary.domain.Sentiment;
import com.cx.summary.domain.Summary;
import org.springframework.stereotype.Component;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
public class MockLlmAdapter implements LlmPort {

    @Override
    public Summary analyzeTranscript(TenantId tenantId, UUID sessionId, String transcriptText) {
        String lowerText = transcriptText.toLowerCase();

        // 1. Primary Issue extraction
        String primaryIssue = "Pricing policy inquiry";
        if (lowerText.contains("dental")) {
            primaryIssue = "Dental coverage query";
        } else if (lowerText.contains("global rider") || lowerText.contains("travel")) {
            primaryIssue = "Travel rider benefits eligibility";
        } else if (lowerText.contains("error") || lowerText.contains("fail")) {
            primaryIssue = "Technical checkout failure";
        }

        // 2. Sentiment classification
        Sentiment sentiment = Sentiment.NEUTRAL;
        if (lowerText.contains("great") || lowerText.contains("excellent") || lowerText.contains("perfect")) {
            sentiment = Sentiment.POSITIVE;
        } else if (lowerText.contains("angry") || lowerText.contains("bad") || lowerText.contains("unhappy")) {
            sentiment = Sentiment.NEGATIVE;
        }

        // 3. Action items extraction
        List<String> actionItems = new ArrayList<>();
        actionItems.add("Email Gold Family Plan summary PDF to the customer.");
        
        boolean followUpRequired = false;
        if (lowerText.contains("dental") || lowerText.contains("no dental")) {
            actionItems.add("Agent to trigger global wellness rider upsell proposal.");
            followUpRequired = true;
        }

        // 4. Narrative Summary extraction
        String narrativeSummary = "The customer requested travel medical benefit details on the Gold family plan tier. " +
                "The agent confirmed $50,000 global coverage was included but noted that dental required an extra Global Rider.";

        return Summary.createNew(
                tenantId,
                sessionId,
                narrativeSummary,
                primaryIssue,
                sentiment,
                actionItems,
                followUpRequired
        );
    }
}
