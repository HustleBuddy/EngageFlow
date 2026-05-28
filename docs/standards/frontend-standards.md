# Frontend Standards

Context: EngageFlow frontend ecosystem for a multi-tenant AI-powered customer engagement SaaS using React, TypeScript, Tailwind, TanStack Query, Zustand, WebSocket, and Jitsi Meet SDK/IFrame API.

Applications:

- Customer widget: customer entry, consent, session creation, Jitsi join, waiting/escalation states.
- Agent dashboard: queue, availability, live call workspace, transcript, AI copilot, after-call workbench.
- Admin portal: tenant settings, users, roles, domains, branding, knowledge-base configuration, integrations, compliance settings, analytics.

## Goals

- Keep frontend code feature-oriented, typed, testable, and safe for AI coding agents to extend.
- Make session, routing, Jitsi, transcript, AI suggestion, recording, and escalation states explicit.
- Protect tenant and customer data in browser storage, logs, analytics, and real-time channels.
- Keep Jitsi integration isolated behind a small adapter layer.
- Prefer predictable UX states over hidden failures.

## Folder Structure

Use a feature-based structure per application with shared packages for cross-app code.

```text
frontend/
|-- apps/
|   |-- customer-widget/
|   |   `-- src/
|   |       |-- app/
|   |       |-- features/
|   |       |   |-- entry-token/
|   |       |   |-- session-start/
|   |       |   |-- consent/
|   |       |   |-- jitsi-call/
|   |       |   `-- post-call/
|   |       |-- shared/
|   |       `-- test/
|   |-- agent-dashboard/
|   |   `-- src/
|   |       |-- app/
|   |       |-- features/
|   |       |   |-- availability/
|   |       |   |-- queue/
|   |       |   |-- live-call/
|   |       |   |-- transcript/
|   |       |   |-- copilot/
|   |       |   |-- recording/
|   |       |   `-- after-call/
|   |       |-- shared/
|   |       `-- test/
|   `-- admin-portal/
|       `-- src/
|           |-- app/
|           |-- features/
|           |   |-- tenants/
|           |   |-- users/
|           |   |-- roles/
|           |   |-- knowledge-base/
|           |   |-- integrations/
|           |   |-- compliance/
|           |   `-- analytics/
|           |-- shared/
|           `-- test/
|-- packages/
|   |-- api-client/
|   |-- realtime-client/
|   |-- jitsi-adapter/
|   |-- auth/
|   |-- design-system/
|   |-- telemetry/
|   `-- test-utils/
```

### Feature Folder Structure

```text
features/live-call/
|-- api/
|-- components/
|-- hooks/
|-- state/
|-- types/
|-- utils/
|-- test/
`-- index.ts
```

### Rules

- Feature code must not import from another feature's internals. Import only from the feature's public `index.ts`.
- Shared packages must be generic enough for at least two apps or represent platform concerns such as auth, API client, telemetry, or Jitsi adapter.
- Do not place domain-specific session or transcript logic in the design system.
- Keep app routing and providers under `app`.
- Keep generated API clients under `packages/api-client`.

## Feature-Based Architecture

### Rules

- Organize by product capability, not technical type.
- Keep workflow state near the feature that owns it.
- Make cross-feature workflows explicit through typed events or shared application state.
- Avoid global stores for server state.

### EngageFlow Feature Ownership

| Feature | App | Owns |
| --- | --- | --- |
| session-start | customer-widget | Entry validation, session creation, initial routing state |
| jitsi-call | customer-widget, agent-dashboard | Jitsi embed lifecycle through adapter |
| queue | agent-dashboard | Live queue, assigned sessions, routing visibility |
| live-call | agent-dashboard | Current session workspace and call controls |
| transcript | agent-dashboard | Live transcript rendering and segment reconciliation |
| copilot | agent-dashboard | AI suggestions, citations, confidence, dismissal/editing |
| recording | agent-dashboard | Recording state and controls |
| after-call | agent-dashboard | Summary review, notes, ticket creation |
| knowledge-base | admin-portal | Document upload, ingestion status, retrieval visibility |
| compliance | admin-portal | Consent, retention, audit configuration |

## Component Design

### Rules

- Components must have one clear responsibility.
- Prefer composition over large configurable components.
- Keep business logic in hooks or feature services, not presentational components.
- Use discriminated unions for workflow states.
- UI must distinguish customer speech, agent speech, AI participant speech, AI suggestions, and system events.
- AI suggestions must never appear as agent-authored notes without explicit user action.

### Component Categories

| Category | Purpose | Example |
| --- | --- | --- |
| Page | Route-level composition | `LiveCallPage` |
| Container | Connects data/state to UI | `LiveCallWorkspaceContainer` |
| Feature component | Domain-specific UI | `TranscriptPanel` |
| Primitive component | Reusable UI | `Button`, `Dialog`, `Tabs` |
| Adapter component | External SDK integration | `JitsiMeetingFrame` |

### Example

```tsx
type TranscriptSegmentProps = {
  speaker: "CUSTOMER" | "AGENT" | "AI_BOT" | "SYSTEM";
  text: string;
  isFinal: boolean;
  confidence?: number;
};

export function TranscriptSegment({ speaker, text, isFinal, confidence }: TranscriptSegmentProps) {
  return (
    <article data-speaker={speaker} data-final={isFinal}>
      <span>{speaker}</span>
      <p>{text}</p>
      {confidence !== undefined && <span>{Math.round(confidence * 100)}%</span>}
    </article>
  );
}
```

### Anti-Patterns

- A `LiveCallPage` that directly opens WebSockets, calls REST APIs, initializes Jitsi, and mutates global stores.
- One `Modal` component with dozens of product-specific flags.
- Rendering raw API error objects.
- Mixing AI suggestion UI with transcript UI without visual distinction.

## Naming Conventions

### Files

```text
PascalCase.tsx for components
camelCase.ts for utilities
useThing.ts for hooks
thing.types.ts for local types
thing.api.ts for API wrappers
thing.store.ts for Zustand stores
thing.test.tsx for component tests
```

### Components and Hooks

```text
CustomerCallPage
AgentQueuePage
LiveCallWorkspace
CopilotSuggestionPanel
RecordingControl
useSessionJoinInfo
useLiveTranscript
useJitsiMeeting
useAgentAvailability
```

### Types

```ts
type EngagementSessionStatus =
  | "CREATED"
  | "WAITING_FOR_ROUTING"
  | "AI_ACTIVE"
  | "WAITING_FOR_AGENT"
  | "AGENT_ACTIVE"
  | "WRAP_UP"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";
```

## State Management

### Server State: TanStack Query

Use TanStack Query for server-derived data.

Examples:

- session details
- join info
- agent queue snapshots
- knowledge document list
- analytics dashboards
- tenant settings

```ts
export function useSession(sessionId: string) {
  return useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => api.sessions.getSession(sessionId),
    staleTime: 5_000,
    retry: (failureCount, error) => isTransientApiError(error) && failureCount < 2,
  });
}
```

#### Rules

- Query keys must include tenant-safe resource identity.
- Do not store server state in Zustand.
- Use invalidation after commands.
- Use optimistic updates only when the rollback behavior is clear.

### Client State: Zustand

Use Zustand for local UI and ephemeral workflow state.

Examples:

- selected queue filters
- active panel layout
- unsaved after-call note draft
- local call control state
- dismissed copilot suggestion ids

```ts
type LiveCallUiState = {
  activePanel: "TRANSCRIPT" | "COPILOT" | "CUSTOMER_CONTEXT";
  setActivePanel: (panel: LiveCallUiState["activePanel"]) => void;
};

export const useLiveCallUiStore = create<LiveCallUiState>((set) => ({
  activePanel: "TRANSCRIPT",
  setActivePanel: (activePanel) => set({ activePanel }),
}));
```

#### Rules

- Do not persist transcript, tokens, Jitsi JWTs, prompts, or PII in localStorage.
- Persist only low-risk UI preferences.
- Keep stores small and feature-scoped.

### State Boundary Checklist

- [ ] Is this server state? Use TanStack Query.
- [ ] Is this ephemeral UI state? Use local component state or Zustand.
- [ ] Is this real-time data? Use realtime client plus query reconciliation.
- [ ] Is this sensitive? Do not persist in browser storage.

## API Integration

### Rules

- Use generated or typed API clients.
- Do not use raw `fetch` directly in components.
- Include correlation id where available.
- Do not pass tenant id from UI unless the backend contract explicitly requires it for privileged admin context.
- Handle `401`, `403`, `404`, `409`, `422`, `429`, and `503` intentionally.
- Use idempotency keys for retryable commands such as session creation and recording controls.

### API Wrapper Example

```ts
export async function createSession(input: CreateSessionInput): Promise<CreateSessionResponse> {
  return apiClient.post("/api/v1/sessions", {
    body: input,
    headers: {
      "Idempotency-Key": input.idempotencyKey,
    },
  });
}
```

### Command Mutation Example

```ts
export function useStartRecording(sessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.recordings.start(sessionId, createIdempotencyKey()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
      queryClient.invalidateQueries({ queryKey: ["recording", sessionId] });
    },
  });
}
```

## WebSocket Handling

Use WebSocket or SSE for live queue, session, transcript, recording, and copilot updates.

### Rules

- Realtime messages must include `type`, `schemaVersion`, `tenantId`, `sessionId` where applicable, and `occurredAt`.
- Validate message shape before mutating UI state.
- Reconnect with bounded exponential backoff.
- Reconcile realtime state with REST query state after reconnect.
- Ignore messages for unauthorized or inactive sessions.
- Do not log transcript payloads or PII from realtime events.

### Message Example

```ts
type RealtimeMessage =
  | {
      type: "transcript.segment.updated";
      schemaVersion: 1;
      tenantId: string;
      sessionId: string;
      segment: TranscriptSegment;
      occurredAt: string;
    }
  | {
      type: "ai.suggestion.generated";
      schemaVersion: 1;
      tenantId: string;
      sessionId: string;
      suggestion: CopilotSuggestion;
      occurredAt: string;
    };
```

### Reconnect Pattern

```ts
export function useSessionRealtime(sessionId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const client = realtimeClient.connect({
      channel: `session:${sessionId}`,
      onMessage: (message) => handleSessionMessage(message, queryClient),
      onReconnect: () => {
        queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
        queryClient.invalidateQueries({ queryKey: ["transcript", sessionId] });
      },
    });

    return () => client.close();
  }, [sessionId, queryClient]);
}
```

## Jitsi Meet SDK / IFrame Integration

### Rules

- Jitsi integration must live in `packages/jitsi-adapter`.
- UI features consume a typed adapter API.
- Frontend must request join info from backend and never generate room names or JWTs.
- Jitsi events must be normalized before feature components consume them.
- Jitsi lifecycle must clean up iframe instances and event listeners on unmount.
- Jitsi errors must transition the UI into a recoverable state.

### Join Info Contract

```ts
export type JitsiJoinInfo = {
  domain: string;
  roomName: string;
  jwt: string;
  displayName: string;
  participantRole: "CUSTOMER" | "AGENT" | "AI_BOT" | "SUPERVISOR";
};
```

### Adapter Example

```ts
export function useJitsiMeeting(joinInfo: JitsiJoinInfo | null) {
  useEffect(() => {
    if (!joinInfo) return;

    const api = createJitsiMeetExternalApi({
      domain: joinInfo.domain,
      roomName: joinInfo.roomName,
      jwt: joinInfo.jwt,
      displayName: joinInfo.displayName,
    });

    api.on("videoConferenceJoined", () => {
      telemetry.track("jitsi_joined", { participantRole: joinInfo.participantRole });
    });

    api.on("readyToClose", () => {
      telemetry.track("jitsi_ready_to_close", { participantRole: joinInfo.participantRole });
    });

    return () => {
      api.dispose();
    };
  }, [joinInfo]);
}
```

## Authentication and Authorization

### Customer Widget

- Uses signed, scoped, expiring entry tokens.
- Must validate token status through backend before session creation or join.
- Must show consent state before recording/transcription where required.

### Agent Dashboard and Admin Portal

- Use OIDC/OAuth2 for authenticated workforce users.
- Store access tokens in secure memory or approved auth library storage.
- Do not expose tenant-switching controls unless user is authorized.
- Route guards must protect pages and data loaders.

### Permission Rendering

```tsx
export function RecordingControl({ permissions, sessionId }: Props) {
  if (!permissions.canManageRecording) {
    return null;
  }

  return <StartRecordingButton sessionId={sessionId} />;
}
```

### Rules

- UI permission checks improve UX but do not replace backend authorization.
- Do not decode JWTs as the sole source of permission truth when backend session context is required.
- Never store Jitsi JWTs, access tokens, or transcript text in localStorage.

## Error Boundaries

### Rules

- Each app must have a top-level error boundary.
- Critical route groups must have feature-level error boundaries.
- Error boundaries must show recovery actions where possible.
- Do not display stack traces or raw API errors.
- Capture sanitized errors with correlation id.

```tsx
export function LiveCallErrorFallback({ resetErrorBoundary }: FallbackProps) {
  return (
    <section role="alert">
      <h2>Call workspace could not load</h2>
      <button onClick={resetErrorBoundary}>Retry</button>
    </section>
  );
}
```

## Loading, Empty, and Degraded States

### Required States

Every data-driven screen must define:

- loading
- empty
- error
- permission denied
- stale/reconnecting if realtime-dependent
- degraded if AI, transcript, or recording is unavailable

### Examples

| Feature | Degraded State |
| --- | --- |
| transcript | "Live transcript unavailable. The call can continue." |
| copilot | "AI suggestions unavailable. Continue manually or escalate." |
| recording | "Recording status unknown. Retry or contact supervisor." |
| queue | "Live updates reconnecting. Showing last known queue." |

## Accessibility

### Rules

- Keyboard navigation is mandatory for agent workflows.
- Interactive controls must have accessible names.
- Do not rely on color alone for sentiment, recording, or connection state.
- Transcript updates must avoid disruptive screen reader spam.
- Modals must trap focus and restore focus on close.
- Use semantic HTML before ARIA.
- Meet WCAG 2.1 AA unless a documented exception exists.

### Checklist

- [ ] Buttons and icon buttons have accessible names.
- [ ] Forms have labels and validation messages.
- [ ] Focus order is logical.
- [ ] Color contrast meets standards.
- [ ] Live regions are intentional and not noisy.
- [ ] Keyboard-only operation works for call controls.

## Responsive Design

### Rules

- Customer widget must work on mobile-first layouts.
- Agent dashboard may optimize for desktop but must remain usable on tablet widths.
- Admin portal must support responsive tables through columns, density controls, or detail drawers.
- Live call layout must prioritize video, transcript, and copilot without overlap.
- Avoid viewport-scaled fonts. Use design tokens.

### Layout Expectations

```text
Customer widget:
  mobile-first, minimal controls, consent visible

Agent dashboard:
  desktop-first, dense queue and live workspace

Admin portal:
  table/detail workflows, filters, audit visibility
```

## Theming

### Rules

- Use Tailwind with design tokens.
- Tenant branding may affect logo, primary accent, and limited theme values.
- Tenant theming must not break accessibility contrast.
- Do not hardcode tenant-specific colors in feature components.
- Keep dark mode support explicit if added; do not accidentally half-support it.

Example token usage:

```tsx
<button className="bg-primary text-primary-foreground hover:bg-primary/90">
  Join call
</button>
```

## Performance Optimization

### Rules

- Split apps by route and heavy feature.
- Lazy-load Jitsi integration until join info is available.
- Virtualize long transcript, audit log, queue, and analytics tables.
- Avoid re-rendering transcript panels on every partial segment when only one row changed.
- Memoize expensive derived state.
- Keep bundle budgets per app.
- Do not ship admin-only dependencies to the customer widget.

### Performance Targets

| Area | Target |
| --- | --- |
| Customer widget initial load | Small bundle, fast interaction on mobile |
| Agent queue updates | No visible jank under burst updates |
| Transcript panel | Smooth rendering for long sessions |
| Jitsi join | Minimal delay after backend join info |
| Copilot suggestions | Non-blocking UI with timeout/degraded state |

## React Hooks and Custom Hooks

### Rules

- Hooks must have a single purpose.
- Hooks that call APIs must use TanStack Query or mutation APIs.
- Hooks that subscribe to realtime events must clean up subscriptions.
- Hooks must not conditionally call other hooks.
- Custom hooks should return explicit status and typed data.

### Good Hooks

```ts
useSession(sessionId)
useSessionJoinInfo(sessionId)
useLiveTranscript(sessionId)
useSessionRealtime(sessionId)
useJitsiMeeting(joinInfo)
useCopilotSuggestions(sessionId)
useAgentAvailability()
```

### Hook Anti-Patterns

- `useLiveCallEverything`
- Hook initializes Jitsi, opens WebSocket, fetches session, mutates Zustand, and tracks analytics.
- Hook hides errors and only returns `null`.

## Reusable Patterns

### Typed Async State

```ts
type AsyncState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; error: AppError }
  | { status: "degraded"; reason: string; data?: T };
```

### Permission Gate

```tsx
export function PermissionGate({ allowed, children }: PropsWithChildren<{ allowed: boolean }>) {
  if (!allowed) return null;
  return <>{children}</>;
}
```

### Realtime Reconciliation

```text
websocket connected
  -> receive event
  -> validate schema
  -> update feature-local realtime cache
  -> invalidate TanStack Query for durable resource when needed
  -> on reconnect, refetch durable resource
```

## Testing

### Unit and Component Tests

Use React Testing Library for behavior-focused tests.

#### Rules

- Test user-visible behavior.
- Test permission rendering.
- Test loading, empty, error, and degraded states.
- Test realtime message handling with fixtures.
- Test Jitsi adapter with mocked SDK.

Example:

```tsx
it("shows degraded transcript state when realtime disconnects", async () => {
  render(<TranscriptPanel sessionId="session-1" />);

  realtime.emitDisconnect();

  expect(await screen.findByText(/showing last known transcript/i)).toBeInTheDocument();
});
```

### Integration Tests

- Test feature flows with mocked API server.
- Test TanStack Query invalidation after mutations.
- Test route guards and auth redirects.
- Test upload flows for knowledge documents.

### End-to-End Tests

Critical E2E flows:

- customer starts and joins session
- agent sees queued session
- agent joins live call workspace
- transcript receives partial and final segments
- AI suggestion appears with citation/confidence
- escalation path updates agent UI
- recording start/stop state changes
- admin uploads knowledge document and sees ingestion status

### Testing Anti-Patterns

- Snapshot-only tests for complex workflows.
- Tests that assert implementation details instead of behavior.
- Real Jitsi dependency in normal CI.
- Real AI provider dependency in normal CI.
- Ignoring permission-denied and reconnect states.

## Observability

### Frontend Telemetry

Track product and reliability events without leaking sensitive data.

Allowed examples:

```text
customer_widget_loaded
session_create_clicked
session_join_started
jitsi_joined
jitsi_join_failed
agent_queue_loaded
transcript_realtime_disconnected
ai_suggestion_rendered
ai_suggestion_accepted
recording_start_clicked
knowledge_upload_started
```

Forbidden telemetry payloads:

- transcript text
- customer email/phone
- raw prompt
- Jitsi JWT
- access token
- recording URL
- knowledge document content

### Error Reporting

#### Rules

- Include app name, route, feature, correlation id, release version, and sanitized error code.
- Do not include PII or tokens.
- Capture WebSocket reconnect failure, Jitsi init failure, API error rates, and rendering errors.

### Analytics Tracking

#### Rules

- Product analytics events must be named consistently.
- Track user action and outcome separately where useful.
- Include tenant id only if approved and safe for analytics tooling.
- Use server-side analytics for authoritative KPIs; frontend analytics is supporting evidence.

## Anti-Patterns

### Architecture Anti-Patterns

- One shared app for customer widget, agent dashboard, and admin portal with all features bundled together.
- Feature modules importing each other's internals.
- Server state duplicated into Zustand.
- Business rules hidden inside presentational components.

### API Anti-Patterns

- Raw `fetch` calls inside components.
- UI-generated tenant ids, Jitsi room names, or Jitsi JWTs.
- Swallowing `403` and showing empty state.
- Retrying non-idempotent commands without idempotency keys.

### Realtime Anti-Patterns

- Trusting WebSocket messages without schema validation.
- Treating realtime events as the only source of truth.
- No reconnect strategy.
- Rendering transcript duplicates because partial/final segments are not reconciled.

### Jitsi Anti-Patterns

- Jitsi SDK calls scattered across features.
- Not disposing iframe API instances.
- Logging Jitsi JWTs or room names.
- Building UI state from Jitsi events without backend reconciliation.

### AI UX Anti-Patterns

- AI suggestions visually indistinguishable from transcript or agent notes.
- Auto-sending AI-generated responses without human confirmation where policy requires review.
- Showing uncited RAG answers as authoritative knowledge.
- Hiding AI failure instead of showing degraded state.

### Security Anti-Patterns

- localStorage for tokens, transcripts, prompts, Jitsi JWTs, or customer PII.
- Browser console logging of session payloads.
- Admin pages protected only by hidden navigation.
- Analytics events containing PII.

## Code Review Rules

Reviewers must block changes that weaken tenant isolation, leak sensitive data, bypass backend authorization, or make Jitsi/AI flows unobservable.

### Review Checklist

- [ ] Feature is placed in the correct app and folder.
- [ ] API access uses typed client and TanStack Query.
- [ ] Server state is not duplicated into Zustand.
- [ ] Realtime events are schema-validated and reconciled.
- [ ] Jitsi integration stays inside adapter.
- [ ] Tokens, transcripts, prompts, and PII are not stored or logged.
- [ ] Loading, empty, error, permission, reconnect, and degraded states exist.
- [ ] AI suggestions are visually distinct and reviewable.
- [ ] Accessibility basics are covered.
- [ ] Tests cover behavior and critical states.
- [ ] Telemetry is sanitized and useful.

### Merge Requirements

- [ ] TypeScript typecheck passes.
- [ ] Lint and formatting pass.
- [ ] Unit/component tests pass.
- [ ] Critical feature tests updated.
- [ ] No bundle regression for customer widget.
- [ ] No sensitive data in logs, telemetry, or browser storage.

