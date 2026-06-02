CREATE TABLE ai_summaries (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL UNIQUE,
    summary TEXT NOT NULL,
    customer_issue TEXT NOT NULL,
    sentiment VARCHAR(30) NOT NULL,
    action_items TEXT NOT NULL, -- Serialized JSON array of strings
    follow_up_required BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_ai_summaries_tenant_session ON ai_summaries (tenant_id, session_id);
