# Patterns: react-dashboard

## Feature Structure

```text
features/live-call/
|-- api/
|-- components/
|-- hooks/
|-- state/
|-- types/
|-- utils/
`-- test/
```

## State Split

- TanStack Query for server state.
- Zustand for local UI state.
- WebSocket client for realtime events with REST reconciliation.
- Jitsi adapter for all SDK/IFrame calls.

## Required UI States

loading, empty, error, permission denied, reconnecting, degraded.

