# Research Summary: AI Intelligence Layer (v2.0)

## Stack Additions

| Technology | Purpose | Version |
|-----------|---------|---------|
| Spring AI BOM | LLM + RAG framework | 1.0.0+ (GA) |
| spring-ai-openai-spring-boot-starter | ChatClient, embeddings | via BOM |
| spring-ai-pgvector-store-starter | Vector storage adapter | via BOM |
| pgvector (PostgreSQL extension) | Vector similarity search | 0.7.0+ |
| OpenAI GPT-4o | Intent, sentiment, copilot | API |
| OpenAI text-embedding-3-small | Document embeddings | API |
| Spring WebSocket (STOMP) | Real-time push to dashboard | existing |

**What NOT to add:** Pinecone, Weaviate, Qdrant, LangChain4J, local LLMs, gRPC.

## Feature Table Stakes

| Feature | Must Have | Complexity |
|---------|----------|-----------|
| KB document upload + chunking + embedding | ✅ | Medium |
| pgvector semantic similarity search | ✅ | Medium |
| Intent classification (structured JSON output) | ✅ | Low |
| Sentiment classification (scored categories) | ✅ | Low |
| AI Orchestrator (coordinate all AI tasks) | ✅ | High |
| Copilot suggestion engine | ✅ | Medium |
| WebSocket push for real-time delivery | ✅ | Medium |
| Kafka event pipeline for AI events | ✅ | Medium |

## Architecture Key Points

- **2 new services**: Knowledge Service + AI Orchestrator (copilot is a use case within orchestrator)
- **Build order**: Knowledge Service → Intent/Sentiment → Copilot → Dashboard Panels → Real-Time Optimization
- **Integration**: AI Orchestrator consumes `transcript.segment.persisted` from existing Kafka topics
- **Data flow**: Transcript → Kafka → AI Orchestrator → (Intent ∥ Sentiment ∥ RAG) → Copilot → WebSocket → Dashboard

## Watch Out For

1. **LLM Latency**: Parallelize intent + sentiment; debounce transcript segments; combine into single LLM call
2. **Tenant Isolation in Vector Search**: ALWAYS filter by tenant_id in SQL WHERE before pgvector similarity
3. **Cost Control**: Debounce segments, cache results, rate limit per tenant, track token usage
4. **RAG Quality**: 500-token chunks with 100-token overlap; minimum similarity threshold 0.7+
5. **Context Window Management**: Sliding window of last 5-10 segments; limit KB chunks to top 3-5
6. **AI Response Validation**: Native structured output + domain enum validation + safe defaults
7. **WebSocket Scoping**: Authenticate connections; scope to tenant/session; handle reconnection gracefully
8. **Embedding Versioning**: Store model version with chunks; plan re-embedding strategy before model changes

## Critical Decision: Copilot as Separate Service?

The user requested `copilot-service` as a separate deployable. Architecturally, the copilot suggestion engine is a use case within the AI Orchestrator since it depends on intent + sentiment + RAG results from the same service. **Recommendation**: Keep copilot as a domain within AI Orchestrator for v2.0. Extract to separate service if complexity warrants in future milestones.

## Risk Summary

| Risk | Impact | Mitigation Phase |
|------|--------|-----------------|
| LLM latency > 2s target | High | Sprint 4, 6 |
| Cross-tenant vector leakage | Critical | Sprint 1 |
| Cost explosion on high-volume calls | High | Sprint 4 |
| Poor RAG quality → bad suggestions | Medium | Sprint 1 |
| WebSocket storms on dashboard | Medium | Sprint 5, 6 |
