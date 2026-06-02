# Technical Concerns & Fragile Areas

**Analysis Date:** 2026-06-02

## 1. Architectural Gaps & Mocked Subsystems

- **Partial Microservice Implementation:** While the system blueprint defines 11 core services (Tenant, Session, Routing, Jitsi Control, Transcript, AI Orchestrator, Knowledge, Ticket, Notification, Analytics, Compliance), the active Java backend codebase (`services/`) only implements **three** core services:
  - `api-gateway`
  - `auth-service`
  - `session-service`
- **Infrastructure Coupling in `session-service`:** Due to the missing specialized services, `session-service` currently takes on extra responsibilities (like mock Jitsi join info credentials generation and inline caches) that will need to be refactored into independent services (e.g., `jitsi-control-service`) as the platform scales.
- **Frontend-Backend Parity:** The frontend portals connect to some routes that are simulated or stubbed on the gateway layer, creating integration risks when deploying fully realized downstream services.

---

## 2. Fragile Code Areas & Operational Risks

### Real-Time WebRTC Media and Jitsi SDK IFrame Leakage
- **IFrame Disposure:** The `jitsi-adapter` class (`web/packages/jitsi-adapter/src/adapter.ts`) wraps the native script tag Jitsi external SDK. Failing to systematically call `dispose()` or clear DOM listeners during React unmount phases triggers major browser memory leaks, zombie frames, and ghost audio sessions.
- **Join Token Timeout:** If a client delays entering the WebRTC conference, signed role-scoped JWT tokens can expire mid-handshake, leaving the frame in an unrecoverable loading loop.

### Real-Time WebSocket and SSE Streaming Resilience
- **Reconnection Sync Lag:** If an agent's network drops briefly, the realtime client disconnects. When it reconnects, any intermediate transcript segments or copilot suggestions emitted to Kafka and Redis are lost. The client must reconcile local state by performing heavy TanStack Query refetches for the durable data.
- **Out-of-Order Segment Insertion:** High-volume streaming from STT engines can emit partial and final transcript segments rapidly. If network packets arrive out of order, the Zustand `addTranscriptLine` handler must robustly merge lines without duplicating entries or flashing stale letters.

---

## 3. Performance & Scaling Bottlenecks

### High-Volume Database Write Amplification
- **Transcript Logging:** In active, multi-participant calls, speech events generate thousands of transcript segments. Persisting every minor provisional and final segment directly to PostgreSQL creates intense database write amplification and index fragmentation on high-traffic tables.
- **Mitigation Needed:** Implementing a write-behind cache or queue aggregator to buffer segments in memory/Redis before executing bulk inserts is critical for high concurrency.

### LLM Orchestration & Copilot Latency Budgets
- **Response Latency:** Generating interactive copilot suggestion cards involves running a RAG vector similarity search, formatting a structured prompt context, and executing a remote LLM API call.
- **SLA Risks:** The entire cycle must finish within a **2-second budget** to remain useful for live support agents. Slow LLM generation speeds or vector indexing delays will cause the agent UI to transition to a degraded state.

---

## 4. Security Risks & Threat Vectors

- **OIDC Token Storage:** Access tokens, refresh tokens, and Jitsi JWT credentials must **never** be cached in browser `localStorage` or `sessionStorage` to prevent Cross-Site Scripting (XSS) extraction. They must reside exclusively in secure in-memory context stores.
- **PII Leakage in Observability Pipelines:** Because transcripts capture conversational support details, there is a severe risk of customer PII (credit cards, names, phone numbers) leaking into structured logs (Grafana Loki) and trace spans (Grafana Tempo). Strict sanitizer filters must strip sensitive substrings at the service border.
- **Privileged Administrative Access:** Central configuration parameters or tenant configuration overrides are resolved on the `api-gateway`. If the gateway's auth check fails to validate tenant ownership bounds on admin endpoints, a cross-tenant data exposure (IDOR vulnerability) will occur.

---

*Concerns analysis: 2026-06-02*
*Review list during sprint threat-modeling exercises*
