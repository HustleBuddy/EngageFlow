package com.cx.summary.domain;

import com.cx.shared.kernel.TenantId;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class SummaryTest {

    @Test
    void shouldCreateSummaryWithValidAttributes() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();
        List<String> actionItems = List.of("Send follow-up email", "Schedule callback");

        Summary summary = Summary.createNew(
                tenantId,
                sessionId,
                "Gold family plan discussion.",
                "Travel medical riders eligibility query",
                Sentiment.POSITIVE,
                actionItems,
                true
        );

        assertNotNull(summary.getId());
        assertEquals(tenantId, summary.getTenantId());
        assertEquals(sessionId, summary.getSessionId());
        assertEquals("Gold family plan discussion.", summary.getSummaryText());
        assertEquals("Travel medical riders eligibility query", summary.getCustomerIssue());
        assertEquals(Sentiment.POSITIVE, summary.getSentiment());
        assertEquals(actionItems, summary.getActionItems());
        assertTrue(summary.isFollowUpRequired());
        assertNotNull(summary.getCreatedAt());
        assertNotNull(summary.getUpdatedAt());
    }

    @Test
    void shouldThrowExceptionWhenSummaryTextIsBlankOrNull() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();
        List<String> actionItems = List.of();

        assertThrows(NullPointerException.class, () ->
                Summary.createNew(tenantId, sessionId, null, "Issue", Sentiment.NEUTRAL, actionItems, false));

        assertThrows(IllegalArgumentException.class, () ->
                Summary.createNew(tenantId, sessionId, "   ", "Issue", Sentiment.NEUTRAL, actionItems, false));
    }

    @Test
    void shouldThrowExceptionWhenCustomerIssueIsBlankOrNull() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();
        List<String> actionItems = List.of();

        assertThrows(NullPointerException.class, () ->
                Summary.createNew(tenantId, sessionId, "Summary", null, Sentiment.NEUTRAL, actionItems, false));

        assertThrows(IllegalArgumentException.class, () ->
                Summary.createNew(tenantId, sessionId, "Summary", "  ", Sentiment.NEUTRAL, actionItems, false));
    }

    @Test
    void shouldThrowExceptionWhenActionItemsListIsNull() {
        TenantId tenantId = new TenantId(UUID.randomUUID());
        UUID sessionId = UUID.randomUUID();

        assertThrows(NullPointerException.class, () ->
                Summary.createNew(tenantId, sessionId, "Summary", "Issue", Sentiment.NEUTRAL, null, false));
    }
}
