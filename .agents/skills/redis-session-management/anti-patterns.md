# Anti-Patterns: redis-session-management

- Redis as source of truth for sessions or transcripts.
- Keys without tenant id.
- No TTL for session memory.
- Storing tokens or Jitsi JWTs.
- Distributed locks around broad workflows.
- Ignoring Redis failure behavior.

