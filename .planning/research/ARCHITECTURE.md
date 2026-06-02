# Architecture Research: AI Intelligence Layer

## Existing Architecture (Post v1.0)

```
Customer Widget → Session Service → Jitsi Call → Recording Service
                                                → Transcript Service
                                                → AI Summary Service
                                  → Kafka Events → Analytics Service
Agent Dashboard ← WebSocket/REST ← All Services
```

## New Components

### 1. Knowledge Service (NEW)
- **Responsibility**: Document ingestion, chunking, embedding, vector storage, semantic retrieval
- **Package**: `com.cx.knowledge`
- **Database**: Extends existing PostgreSQL with pgvector extension + `kb_documents` and `kb_chunks` tables
- **Inbound**: REST API (document upload, search), Kafka consumer (document.uploaded)
- **Outbound**: VectorStore queries (pgvector), embedding API calls (OpenAI)

### 2. AI Orchestrator (NEW)
- **Responsibility**: Central LLM coordination — intent, sentiment, RAG retrieval, prompt assembly, copilot generation
- **Package**: `com.cx.ai.orchestrator`
- **Database**: PostgreSQL for AI result persistence (intent_results, sentiment_results, copilot_suggestions)
- **Inbound**: Kafka consumer (transcript.segment.received), REST API for on-demand analysis
- **Outbound**: OpenAI API (GPT-4o), Knowledge Service (RAG retrieval), Kafka producer (intent.detected, sentiment.detected, copilot.suggestion.generated), WebSocket (push to dashboard)

### 3. Copilot Suggestion as Domain within AI Orchestrator
- **Note**: Per the user's request for a `copilot-service`, but architecturally the copilot suggestion engine is a use case within the AI Orchestrator — not a separate deployable. It consumes intent + sentiment + RAG results and produces suggestions.
- **If separated later**: Can be extracted into its own service when complexity warrants.

## Integration Points

### With Existing Transcript Service
```
Transcript Service → publishes transcript.segment.persisted → Kafka
AI Orchestrator → consumes transcript.segment.persisted → triggers analysis pipeline
```

### With Existing Kafka Infrastructure
New topics to add:
- `transcript.segment.received` (already exists as `transcript.generated`)
- `intent.detected`
- `sentiment.detected`
- `knowledge.retrieved`
- `copilot.suggestion.generated`

### With Agent Dashboard (Frontend)
```
AI Orchestrator → WebSocket STOMP → Agent Dashboard
New panels:
  - AI Copilot Suggestion Panel
  - Intent Display Widget
  - Sentiment Indicator Widget
  - Knowledge Sources Panel
```

### With Redis Cache
```
AI results cached in Redis for:
  - Deduplication (same segment processed twice)
  - Latest state snapshot (current intent, sentiment for session)
  - Conversation memory window (last N segments)
```

## Data Flow (End-to-End)

```
Customer speaks
  → STT produces transcript segment
  → Transcript Service persists segment
  → Kafka: transcript.segment.persisted
  → AI Orchestrator consumes event
    → Step 1: Intent classification (GPT-4o structured output)
    → Step 2: Sentiment classification (GPT-4o structured output)
    → Step 3: RAG retrieval (Knowledge Service → pgvector similarity search)
    → Step 4: Copilot suggestion assembly (GPT-4o with context)
    → Publish: intent.detected, sentiment.detected, copilot.suggestion.generated
    → WebSocket push to Agent Dashboard
  → Agent sees: suggestion, intent, sentiment, KB sources
```

## Suggested Build Order

| Order | Component | Depends On | Rationale |
|-------|-----------|-----------|-----------|
| 1 | Knowledge Service (KB + RAG) | pgvector extension | Foundation — copilot needs KB articles to ground suggestions |
| 2 | AI Orchestrator (Intent + Sentiment) | Kafka (existing) | Classification services are simpler; validate Spring AI integration |
| 3 | AI Orchestrator (Copilot Engine) | Knowledge Service + Intent + Sentiment | Combines all signals into actionable suggestions |
| 4 | Agent Dashboard AI Panels | AI Orchestrator (WebSocket) | Frontend renders what backend produces |
| 5 | Real-Time Pipeline Optimization | All above | Tune latency, debouncing, caching for <2s target |

## Database Schema Additions

### Knowledge Service Tables
```sql
-- New tables in existing PostgreSQL instance
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE kb_documents (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    name VARCHAR(500) NOT NULL,
    source VARCHAR(1000),
    content_type VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    chunk_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE kb_chunks (
    id UUID PRIMARY KEY,
    document_id UUID NOT NULL REFERENCES kb_documents(id),
    tenant_id UUID NOT NULL,
    chunk_text TEXT NOT NULL,
    chunk_index INTEGER NOT NULL,
    embedding vector(1536),
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_kb_chunks_embedding ON kb_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_kb_documents_tenant ON kb_documents (tenant_id, status);
CREATE INDEX idx_kb_chunks_tenant_doc ON kb_chunks (tenant_id, document_id);
```

### AI Orchestrator Tables
```sql
CREATE TABLE intent_results (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL,
    segment_id UUID,
    intent VARCHAR(100) NOT NULL,
    confidence DOUBLE PRECISION NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE sentiment_results (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL,
    segment_id UUID,
    sentiment VARCHAR(100) NOT NULL,
    score DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE copilot_suggestions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL,
    suggestion TEXT NOT NULL,
    confidence DOUBLE PRECISION,
    source_document_id UUID,
    intent VARCHAR(100),
    sentiment VARCHAR(100),
    status VARCHAR(50) DEFAULT 'GENERATED',
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_intent_tenant_session ON intent_results (tenant_id, session_id, created_at DESC);
CREATE INDEX idx_sentiment_tenant_session ON sentiment_results (tenant_id, session_id, created_at DESC);
CREATE INDEX idx_copilot_tenant_session ON copilot_suggestions (tenant_id, session_id, created_at DESC);
```
