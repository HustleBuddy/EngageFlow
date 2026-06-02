CREATE TABLE analytics_metrics (
    tenant_id UUID PRIMARY KEY,
    total_sessions BIGINT NOT NULL DEFAULT 0,
    completed_sessions BIGINT NOT NULL DEFAULT 0,
    total_duration BIGINT NOT NULL DEFAULT 0,
    recording_success_count BIGINT NOT NULL DEFAULT 0,
    transcript_coverage_count BIGINT NOT NULL DEFAULT 0,
    summary_generation_count BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL
);
