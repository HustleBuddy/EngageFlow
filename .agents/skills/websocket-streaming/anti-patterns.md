# Anti-Patterns: websocket-streaming

- Trusting messages without schema validation.
- Treating websocket as source of truth.
- No reconnect strategy.
- Broadcasting tenant-wide transcript events unnecessarily.
- Logging transcript payloads.
- Subscribing clients based only on client-provided tenant id.

