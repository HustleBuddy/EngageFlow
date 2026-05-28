# Patterns: websocket-streaming

## Message Shape

```ts
type RealtimeMessage = {
  type: string;
  schemaVersion: number;
  tenantId: string;
  sessionId?: string;
  occurredAt: string;
  payload: unknown;
};
```

## Reconciliation Pattern

```text
connect
  -> subscribe to authorized channel
  -> validate message
  -> update realtime cache
  -> on reconnect, refetch durable REST state
```

## Channels

```text
tenant:{tenantId}:queue
tenant:{tenantId}:session:{sessionId}
tenant:{tenantId}:agent:{agentId}
```

