package com.cx.summary.adapter.out.persistence;

import com.cx.summary.domain.Sentiment;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ai_summaries")
public class SummaryEntity {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "session_id", nullable = false, unique = true)
    private UUID sessionId;

    @Column(name = "summary", nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(name = "customer_issue", nullable = false, columnDefinition = "TEXT")
    private String customerIssue;

    @Column(name = "sentiment", nullable = false)
    @Enumerated(EnumType.STRING)
    private Sentiment sentiment;

    @Column(name = "action_items", nullable = false, columnDefinition = "TEXT")
    private String actionItems; // Stored as serialized JSON string

    @Column(name = "follow_up_required", nullable = false)
    private boolean followUpRequired;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public SummaryEntity() {}

    public SummaryEntity(UUID id, UUID tenantId, UUID sessionId, String summary, String customerIssue, Sentiment sentiment, String actionItems, boolean followUpRequired, Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.tenantId = tenantId;
        this.sessionId = sessionId;
        this.summary = summary;
        this.customerIssue = customerIssue;
        this.sentiment = sentiment;
        this.actionItems = actionItems;
        this.followUpRequired = followUpRequired;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getTenantId() {
        return tenantId;
    }

    public void setTenantId(UUID tenantId) {
        this.tenantId = tenantId;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public void setSessionId(UUID sessionId) {
        this.sessionId = sessionId;
    }

    public String getSummary() {
        return summary;
    }

    public void setSummary(String summary) {
        this.summary = summary;
    }

    public String getCustomerIssue() {
        return customerIssue;
    }

    public void setCustomerIssue(String customerIssue) {
        this.customerIssue = customerIssue;
    }

    public Sentiment getSentiment() {
        return sentiment;
    }

    public void setSentiment(Sentiment sentiment) {
        this.sentiment = sentiment;
    }

    public String getActionItems() {
        return actionItems;
    }

    public void setActionItems(String actionItems) {
        this.actionItems = actionItems;
    }

    public boolean isFollowUpRequired() {
        return followUpRequired;
    }

    public void setFollowUpRequired(boolean followUpRequired) {
        this.followUpRequired = followUpRequired;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
