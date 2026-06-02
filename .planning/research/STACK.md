# Stack Research: AI Intelligence Layer

## New Dependencies Required

### Spring AI Framework (v1.0.x GA)
- **Artifact**: `spring-ai-bom` v1.0.0+ (GA since May 2025)
- **Key Starters**:
  - `spring-ai-openai-spring-boot-starter` — ChatClient, structured outputs, embeddings
  - `spring-ai-pgvector-store-starter` — VectorStore with pgvector backend
- **Why**: Production-ready Spring ecosystem integration. Type-safe ChatClient API, native structured output advisors, Micrometer observability built-in.
- **Integration**: Add BOM to parent POM; each AI service imports relevant starters.

### OpenAI GPT-4o
- **Model**: `gpt-4o` for intent classification, sentiment analysis, copilot suggestion generation
- **Structured Outputs**: Use `ENABLE_NATIVE_STRUCTURED_OUTPUT` advisor for guaranteed JSON schema compliance
- **Embedding Model**: `text-embedding-3-small` or `text-embedding-3-large` for document vectorization
- **Why GPT-4o**: Best balance of quality, speed, and cost for real-time copilot use cases. Sub-second response times for classification tasks.

### PostgreSQL pgvector Extension
- **Extension**: `CREATE EXTENSION IF NOT EXISTS vector;`
- **Spring AI Config**:
  ```yaml
  spring.ai.vectorstore.pgvector:
    index-type: HNSW
    distance-type: COSINE_DISTANCE
    dimensions: 1536  # text-embedding-3-small
  ```
- **Why**: Avoids introducing external vector DB (Pinecone, Weaviate, Qdrant). pgvector is sufficient for knowledge base scale at our stage. Same PostgreSQL instance, no new infrastructure.

### WebSocket (Spring WebSocket / STOMP)
- **Artifact**: `spring-boot-starter-websocket`
- **Why**: Real-time copilot suggestion push to Agent Dashboard. Sub-2-second latency target requires push, not polling.
- **Protocol**: STOMP over WebSocket for topic-based subscriptions per session/tenant.

### Redis Cache Additions
- **Purpose**: Cache AI responses (intent, sentiment, suggestions) for idempotency and dedup
- **Key patterns**:
  - `tenant:{tenantId}:ai:intent:{sessionId}:latest`
  - `tenant:{tenantId}:ai:sentiment:{sessionId}:latest`
  - `tenant:{tenantId}:ai:copilot:{sessionId}:latest`
- **TTL**: 5-15 minutes for AI results; conversation memory snapshots per session

## What NOT to Add

| Technology | Reason to Skip |
|-----------|----------------|
| Pinecone / Weaviate / Qdrant | pgvector sufficient; avoid infra complexity |
| LangChain4J | Spring AI covers all needed RAG/LLM patterns natively |
| Custom embedding server | OpenAI embeddings API is adequate at current scale |
| gRPC for AI services | REST + Kafka sufficient; gRPC adds complexity without clear benefit |
| Ollama / local models | External API provider (OpenAI) is the v2.0 target |

## Version Matrix

| Dependency | Version | Notes |
|-----------|---------|-------|
| Spring AI BOM | 1.0.0+ | GA, production-ready |
| spring-ai-openai-spring-boot-starter | via BOM | ChatClient + Embeddings |
| spring-ai-pgvector-store-starter | via BOM | VectorStore adapter |
| pgvector (PostgreSQL extension) | 0.7.0+ | HNSW index support |
| spring-boot-starter-websocket | 3.x (existing) | STOMP over WebSocket |
| OpenAI API | gpt-4o, text-embedding-3-small | Structured output support |
