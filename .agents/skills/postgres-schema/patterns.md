# Patterns: postgres-schema

## Tenant-Scoped Table

```sql
CREATE TABLE engagement_sessions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_engagement_sessions_tenant_status
    ON engagement_sessions (tenant_id, status, created_at DESC);
```

## Repository Method

```java
Optional<EngagementSessionEntity> findByTenantIdAndId(UUID tenantId, UUID id);
```

