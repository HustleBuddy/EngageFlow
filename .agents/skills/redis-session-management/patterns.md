# Patterns: redis-session-management

## Key Naming

```text
tenant:{tenantId}:session:{sessionId}:presence
tenant:{tenantId}:routing:queue:{queueId}
tenant:{tenantId}:conversation:{sessionId}:memory
tenant:{tenantId}:idempotency:{operation}:{key}
```

## Usage Fit

- Agent availability
- Live routing queues
- Short-lived conversation memory
- Idempotency window
- Realtime fan-out coordination

