-- V2__add_session_fields_and_participants.sql
-- Alter engagement_sessions to add required fields and audit fields
ALTER TABLE engagement_sessions ADD COLUMN session_type VARCHAR(50) NOT NULL DEFAULT 'VIDEO';
ALTER TABLE engagement_sessions ADD COLUMN room_id VARCHAR(100);
ALTER TABLE engagement_sessions ADD COLUMN created_by VARCHAR(100);
ALTER TABLE engagement_sessions ADD COLUMN updated_by VARCHAR(100);
ALTER TABLE engagement_sessions ADD COLUMN correlation_id VARCHAR(100);

-- Populate room_id for any existing data using session ID mapping
UPDATE engagement_sessions SET room_id = 'room-' || SUBSTRING(id::text FROM 1 FOR 8) WHERE room_id IS NULL;

-- Make room_id and session_type constrained appropriately
ALTER TABLE engagement_sessions ALTER COLUMN room_id SET NOT NULL;
ALTER TABLE engagement_sessions ADD CONSTRAINT uq_engagement_sessions_room_id UNIQUE (room_id);

-- Create engagement_session_participants table for participant tracking
CREATE TABLE engagement_session_participants (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    participant_id UUID NOT NULL,
    role VARCHAR(50) NOT NULL,
    joined_at TIMESTAMP WITH TIME ZONE NOT NULL,
    left_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT fk_session FOREIGN KEY (session_id) REFERENCES engagement_sessions(id) ON DELETE CASCADE
);

-- Indexing for tenant isolation and query performance
CREATE INDEX idx_session_participants_session ON engagement_session_participants(session_id);
CREATE INDEX idx_session_participants_tenant ON engagement_session_participants(tenant_id);
CREATE INDEX idx_session_participants_composite ON engagement_session_participants(tenant_id, session_id);
