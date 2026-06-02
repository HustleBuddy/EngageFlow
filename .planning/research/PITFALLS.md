# Pitfalls Research: AI Intelligence Layer

## 1. LLM Latency in Real-Time Pipeline

**Risk**: GPT-4o calls take 500ms-3s. Chaining intent + sentiment + RAG + copilot sequentially could exceed the 2-second target.

**Prevention**:
- Parallelize intent and sentiment classification (independent tasks)
- Use batch/debounce for rapid transcript segments (don't call LLM per word)
- Cache repeated/similar queries with TTL
- Consider combining intent + sentiment into a single LLM call with structured output
- Set aggressive timeouts (2s) with graceful degradation

**Phase to address**: Sprint 4 (AI Orchestrator) and Sprint 6 (Real-Time Pipeline)

## 2. RAG Quality — Garbage In, Garbage Out

**Risk**: Poor chunking strategy leads to irrelevant or hallucinated copilot suggestions. Chunks too small lose context; too large dilute relevance.

**Prevention**:
- Start with 500-token chunks with 100-token overlap
- Include document metadata in chunk context (title, section, source)
- Filter by tenant_id AND document status (ACTIVE only) in every vector query
- Set minimum similarity threshold (0.7+) — return nothing rather than bad results
- Log retrieval quality metrics (hit rate, relevance scores)

**Phase to address**: Sprint 1 (Knowledge Service)

## 3. Tenant Isolation in Vector Search

**Risk**: Cross-tenant data leakage in pgvector similarity search if tenant_id filtering is not enforced at the query level.

**Prevention**:
- ALWAYS filter by tenant_id in WHERE clause before similarity search
- Never rely on pgvector similarity alone — SQL WHERE tenant_id = ? AND ... ORDER BY embedding <=> query_embedding
- Validate tenant_id in every Knowledge Service API and Kafka consumer
- Add integration tests verifying tenant isolation in vector queries

**Phase to address**: Sprint 1 (Knowledge Service)

## 4. LLM Cost Explosion

**Risk**: Every transcript segment triggers multiple LLM calls. High-volume call centers could generate massive OpenAI bills.

**Prevention**:
- Debounce: Accumulate 3-5 segments before triggering AI analysis
- Cache: Redis cache for identical/similar queries within session
- Rate limit: Per-tenant rate limiting on AI Orchestrator
- Metrics: Track token usage per tenant, per session
- Fallback: Use smaller models (gpt-4o-mini) for classification, reserve gpt-4o for copilot generation

**Phase to address**: Sprint 4 (AI Orchestrator)

## 5. Conversation Context Window Management

**Risk**: Sending entire transcript to LLM for each suggestion quickly exceeds context limits and increases cost/latency.

**Prevention**:
- Use sliding window of last 5-10 transcript segments as conversation context
- Store conversation memory snapshots in Redis per session
- Include only relevant KB chunks (top 3-5 from RAG) in copilot prompt
- Structure prompts to minimize token usage while preserving context

**Phase to address**: Sprint 4 (AI Orchestrator) and Sprint 5 (Copilot)

## 6. WebSocket Connection Management

**Risk**: WebSocket connections not properly scoped to tenant/session. Reconnection storms after agent dashboard refresh.

**Prevention**:
- Authenticate WebSocket connections with session token
- Scope STOMP subscriptions: /topic/tenant/{tenantId}/session/{sessionId}/copilot
- Implement heartbeat and graceful reconnection
- Rate limit WebSocket messages per connection
- Handle connection lifecycle (connect, disconnect, subscribe, unsubscribe)

**Phase to address**: Sprint 6 (Real-Time Pipeline)

## 7. AI Response Validation

**Risk**: LLM produces invalid intent categories, out-of-range confidence scores, or inappropriate copilot suggestions.

**Prevention**:
- Use native structured output with strict JSON schema enforcement
- Validate all AI responses against domain enums (IntentType, SentimentCategory)
- Reject and log invalid responses; return safe defaults
- Content safety check on copilot suggestions before delivery
- Never pass raw LLM output to frontend without validation

**Phase to address**: Sprint 4 (AI Orchestrator)

## 8. Embedding Drift and Model Versioning

**Risk**: Changing embedding model (e.g., text-embedding-3-small → text-embedding-3-large) invalidates all existing vectors.

**Prevention**:
- Store embedding model version alongside chunks in metadata
- Plan re-embedding strategy before any model change
- Version vector dimensions in schema (1536 for text-embedding-3-small)
- Never mix embeddings from different models in same search

**Phase to address**: Sprint 1 (Knowledge Service)

## 9. Kafka Consumer Ordering and Deduplication

**Risk**: Out-of-order transcript segments lead to stale intent/sentiment overwriting fresher results. Duplicate processing on Kafka rebalance.

**Prevention**:
- Use segment timestamp for ordering, not Kafka offset
- Idempotency key: tenant_id + session_id + segment_id
- Compare timestamps before overwriting latest intent/sentiment in Redis
- Dead-letter queue for processing failures

**Phase to address**: Sprint 6 (Real-Time Pipeline)

## 10. Frontend Panel Performance

**Risk**: Frequent WebSocket updates (every 1-2 seconds) cause re-render storms in Agent Dashboard.

**Prevention**:
- Throttle UI updates (max 2-3 per second)
- Use React memoization for AI panels
- Diff-based state updates (only re-render changed panels)
- Lazy-load Knowledge Sources panel (fetch on expand)

**Phase to address**: Sprint 5 (Copilot Dashboard) and Sprint 6 (Real-Time Pipeline)
