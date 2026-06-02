# Feature Research: AI Intelligence Layer

## 1. Knowledge Base & RAG

**Table Stakes:**
- Document upload (PDF, TXT, DOCX) with tenant isolation
- Document chunking with configurable chunk size and overlap
- Embedding generation via OpenAI text-embedding-3-small
- Semantic similarity search with top-K retrieval
- Document status lifecycle (PENDING → PROCESSING → ACTIVE → ARCHIVED)
- Tenant-scoped vector namespace filtering

**Differentiators:**
- Citation tracking (which KB article sourced each copilot suggestion)
- Metadata-enriched chunks (source document, section, page, audience tags)
- Chunk deduplication across document versions
- Document audience scoping (AGENT_COPILOT, CUSTOMER_FACING, INTERNAL)

**Anti-Features:**
- ❌ Real-time web crawling for KB content — complexity without clear value
- ❌ Multi-modal document parsing (images, tables) — defer to v3

**Complexity:** Medium — pgvector integration is well-supported by Spring AI

## 2. Intent Detection

**Table Stakes:**
- Classify transcript segments into predefined intent categories
- Structured JSON output with intent label + confidence score
- Support categories: TECHNICAL_SUPPORT, BILLING, NEW_PURCHASE, CANCELLATION, UPGRADE, COMPLAINT, ESCALATION, GENERAL_QUERY
- Configurable intent taxonomy per tenant (future)

**Differentiators:**
- Dynamic intent updating as conversation progresses (intent can shift mid-call)
- Intent confidence threshold with UNKNOWN fallback
- Intent history tracking per session (intent journey)
- Reason field explaining classification rationale

**Anti-Features:**
- ❌ Training custom NLU models per tenant — use GPT-4o structured output instead
- ❌ Intent hierarchy (multi-level classification) — keep flat for v2.0

**Complexity:** Low — GPT-4o with structured output handles this reliably

## 3. Sentiment Detection

**Table Stakes:**
- Classify customer emotional state: POSITIVE, NEUTRAL, FRUSTRATED, ANGRY, CONFUSED
- Confidence/intensity score (0.0-1.0)
- Per-segment sentiment tracking
- Overall session sentiment aggregation

**Differentiators:**
- ESCALATION_RISK category with automatic supervisor alerting
- Sentiment trend visualization (improving/declining over call duration)
- Sentiment-triggered copilot tone adjustments
- De-escalation suggestion triggers

**Anti-Features:**
- ❌ Acoustic analysis (tone, pitch, pace) — text-only analysis for v2.0
- ❌ Agent sentiment analysis — focus on customer sentiment only

**Complexity:** Low — similar to intent detection; GPT-4o structured output

## 4. AI Orchestrator

**Table Stakes:**
- Central coordination of intent, sentiment, and RAG retrieval
- Prompt template management with variable substitution
- Response validation (schema compliance, safety checks)
- Fallback handling for API failures
- Request/response logging (without PII)

**Differentiators:**
- Tool call orchestration (RAG retrieval as a tool)
- Response caching with semantic deduplication
- Rate limiting per tenant
- Conversation memory window (last N segments as context)
- Model fallback chain (primary → secondary on failure)

**Anti-Features:**
- ❌ Multi-model routing (different LLMs for different tasks) — single provider for v2.0
- ❌ Autonomous agent actions (auto-create tickets, auto-escalate) — suggest only, human decides

**Complexity:** High — this is the central nervous system; must be robust

## 5. Live Agent Copilot

**Table Stakes:**
- Suggested response text based on conversation context
- Source attribution (which KB article informed the suggestion)
- Intent and sentiment context displayed alongside suggestion
- Confidence score per suggestion
- Dismiss/accept interaction model

**Differentiators:**
- Multiple suggestion options (2-3 alternatives)
- Tone-aware suggestions (empathetic when customer frustrated)
- Next-best-action recommendations beyond scripted responses
- Suggestion history per session

**Anti-Features:**
- ❌ Auto-send suggestions to customer — agent must review and choose
- ❌ Full conversation drafting — short, actionable suggestions only

**Complexity:** Medium — depends on orchestrator quality

## 6. Real-Time Streaming Pipeline

**Table Stakes:**
- Live transcript segment → Kafka event → AI processing → WebSocket push
- Sub-2-second end-to-end latency for copilot suggestions
- Kafka topics: transcript.segment.received, intent.detected, sentiment.detected, copilot.suggestion.generated, knowledge.retrieved
- WebSocket STOMP subscriptions per session/tenant

**Differentiators:**
- Debouncing/batching for rapid transcript segments (avoid LLM flooding)
- Graceful degradation when AI services are slow or unavailable
- Backpressure handling for high-volume calls

**Anti-Features:**
- ❌ Server-Sent Events fallback — WebSocket sufficient for agent dashboard
- ❌ Real-time video analysis — text/transcript only

**Complexity:** High — real-time distributed system with latency constraints
