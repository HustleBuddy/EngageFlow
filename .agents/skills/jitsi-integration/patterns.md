# Patterns: jitsi-integration

## Backend Join Info

```json
{
  "domain": "meet.example.com",
  "roomName": "tenant-safe-opaque-room",
  "jwt": "short-lived-role-scoped-token",
  "displayName": "Agent",
  "participantRole": "AGENT"
}
```

## Frontend Adapter

```ts
export type JitsiJoinInfo = {
  domain: string;
  roomName: string;
  jwt: string;
  displayName: string;
  participantRole: "CUSTOMER" | "AGENT" | "AI_BOT" | "SUPERVISOR";
};
```

## Recording Flow

```text
authorized command -> consent check -> Jitsi Control Service -> Jibri -> object storage -> jitsi.recording.completed
```

