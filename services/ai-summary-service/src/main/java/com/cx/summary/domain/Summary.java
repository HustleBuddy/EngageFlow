package com.cx.summary.domain;

import com.cx.shared.kernel.TenantId;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public class Summary {
    private final UUID id;
    private final TenantId tenantId;
    private final UUID sessionId;
    private final String summaryText;
    private final String customerIssue;
    private final Sentiment sentiment;
    private final List<String> actionItems;
    private final boolean followUpRequired;
    private final Instant createdAt;
    private Instant updatedAt;

    public Summary(UUID id, TenantId tenantId, UUID sessionId, String summaryText, String customerIssue, Sentiment sentiment, List<String> actionItems, boolean followUpRequired, Instant createdAt, Instant updatedAt) {
        this.id = Objects.requireNonNull(id, "Summary ID cannot be null");
        this.tenantId = Objects.requireNonNull(tenantId, "Tenant ID cannot be null");
        this.sessionId = Objects.requireNonNull(sessionId, "Session ID cannot be null");
        
        Objects.requireNonNull(summaryText, "Summary narrative text cannot be null");
        if (summaryText.isBlank()) {
            throw new IllegalArgumentException("Summary narrative text cannot be empty or blank");
        }
        this.summaryText = summaryText;

        Objects.requireNonNull(customerIssue, "Customer issue text cannot be null");
        if (customerIssue.isBlank()) {
            throw new IllegalArgumentException("Customer issue text cannot be empty or blank");
        }
        this.customerIssue = customerIssue;

        this.sentiment = Objects.requireNonNull(sentiment, "Sentiment cannot be null");
        this.actionItems = new ArrayList<>(Objects.requireNonNull(actionItems, "Action items list cannot be null"));
        this.followUpRequired = followUpRequired;
        this.createdAt = Objects.requireNonNull(createdAt, "CreatedAt timestamp cannot be null");
        this.updatedAt = Objects.requireNonNull(updatedAt, "UpdatedAt timestamp cannot be null");
    }

    public static Summary createNew(TenantId tenantId, UUID sessionId, String summaryText, String customerIssue, Sentiment sentiment, List<String> actionItems, boolean followUpRequired) {
        Instant now = Instant.now();
        return new Summary(
                UUID.randomUUID(),
                tenantId,
                sessionId,
                summaryText,
                customerIssue,
                sentiment,
                actionItems,
                followUpRequired,
                now,
                now
        );
    }

    public UUID getId() {
        return id;
    }

    public TenantId getTenantId() {
        return tenantId;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public String getSummaryText() {
        return summaryText;
    }

    public String getCustomerIssue() {
        return customerIssue;
    }

    public Sentiment getSentiment() {
        return sentiment;
    }

    public List<String> getActionItems() {
        return new ArrayList<>(actionItems);
    }

    public boolean isFollowUpRequired() {
        return followUpRequired;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void updateTimestamp() {
        this.updatedAt = Instant.now();
    }
}
