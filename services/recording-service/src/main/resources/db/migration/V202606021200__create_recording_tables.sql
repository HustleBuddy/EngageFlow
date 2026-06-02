CREATE TABLE recordings (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL,
    recording_url TEXT,
    duration INTEGER DEFAULT 0,
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_recordings_tenant_session ON recordings (tenant_id, session_id, created_at DESC);
