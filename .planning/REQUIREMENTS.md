# Requirements: EngageFlow v2.0 AI Intelligence Layer

**Defined:** 2026-06-02
**Core Value:** Provide a seamless, durable business record for every customer call engagement with real-time AI assistance, streaming transcription, and automated summaries.

## v2 Requirements

### 1. Knowledge Base & RAG

- [ ] **KB-01**: User can upload documents (PDF, TXT, DOCX) to the knowledge base via `POST /kb/documents`
- [ ] **KB-02**: System parses uploaded documents into chunks with configurable chunk size and overlap
- [ ] **KB-03**: System generates embeddings for document chunks via OpenAI text-embedding-3-small
- [ ] **KB-04**: System stores document chunk embeddings in PostgreSQL pgvector with tenant isolation
- [ ] **KB-05**: User can search the knowledge base via `POST /kb/search` with semantic similarity
- [ ] **KB-06**: User can list all documents via `GET /kb/documents` with status lifecycle (PENDING/PROCESSING/ACTIVE/ARCHIVED)
- [ ] **KB-07**: System tracks citation metadata per chunk (source document, section, audience)

### 2. Intent Detection

- [ ] **INTNT-01**: System classifies transcript segments into structured intent categories (TECHNICAL_SUPPORT, BILLING, NEW_PURCHASE, CANCELLATION, UPGRADE, COMPLAINT, ESCALATION, GENERAL_QUERY)
- [ ] **INTNT-02**: Intent classification returns structured JSON with intent label, confidence score (0.0-1.0), and classification reason
- [ ] **INTNT-03**: Intent detection triggers on each transcript segment via Kafka event pipeline
- [ ] **INTNT-04**: System publishes `intent.detected` Kafka events after classification

### 3. Sentiment Detection

- [ ] **SENT-01**: System classifies customer emotional state into categories (POSITIVE, NEUTRAL, FRUSTRATED, ANGRY, CONFUSED, ESCALATION_RISK)
- [ ] **SENT-02**: Sentiment classification returns structured JSON with sentiment label and confidence score (0.0-1.0)
- [ ] **SENT-03**: Sentiment detection triggers on each transcript segment via Kafka event pipeline
- [ ] **SENT-04**: System publishes `sentiment.detected` Kafka events after classification
- [ ] **SENT-05**: Agent Dashboard displays real-time customer mood indicator (color-coded: green=positive, yellow=neutral, red=frustrated/angry)

### 4. AI Orchestrator

- [ ] **ORCH-01**: AI Orchestrator coordinates intent, sentiment, and RAG retrieval as a centralized service
- [ ] **ORCH-02**: AI Orchestrator assembles context-aware prompts using conversation window (last 5-10 segments) and top KB results
- [ ] **ORCH-03**: AI Orchestrator validates all LLM responses against domain schemas (intent enums, sentiment enums, confidence ranges) before delivery
- [ ] **ORCH-04**: AI Orchestrator implements caching and deduplication for repeated transcript patterns via Redis
- [ ] **ORCH-05**: AI Orchestrator applies per-tenant rate limiting on LLM API calls
- [ ] **ORCH-06**: AI Orchestrator handles fallback gracefully when OpenAI API is unavailable (safe defaults, no crash)

### 5. Live Agent Copilot

- [ ] **CPLT-01**: System generates copilot suggestions combining transcript context, detected intent, sentiment, and relevant KB articles
- [ ] **CPLT-02**: Copilot suggestions include source attribution (KB document ID and title that informed the suggestion)
- [ ] **CPLT-03**: Agent Dashboard displays AI Copilot suggestion panel with suggested response text and confidence score
- [ ] **CPLT-04**: Agent Dashboard displays detected intent classification alongside copilot suggestions
- [ ] **CPLT-05**: Agent Dashboard displays KB source references used for each suggestion with document links

### 6. Real-Time Streaming Pipeline

- [ ] **RTPIPE-01**: Live transcript segments flow through Kafka to AI Orchestrator for real-time processing
- [ ] **RTPIPE-02**: AI Orchestrator pushes copilot suggestions to Agent Dashboard via WebSocket STOMP in <2 seconds end-to-end
- [ ] **RTPIPE-03**: System publishes Kafka events for all AI processing stages (`intent.detected`, `sentiment.detected`, `knowledge.retrieved`, `copilot.suggestion.generated`)
- [ ] **RTPIPE-04**: Agent Dashboard displays live-updating AI Copilot, Intent, Sentiment, and Knowledge panels during active calls

## v3 Requirements

- **WHSP-01**: Transition to self-hosted speech models (Whisper/WhisperX/NeMo) for transcription
- **SYNC-01**: Auto-synchronize finalized AI summaries and ticketing statuses to external CRMs (Salesforce/HubSpot)
- **MLRT-01**: Multi-model LLM routing with dynamic provider switching based on task complexity and cost
- **AUTON-01**: Customer-facing autonomous AI chatbot for pre-agent intake and simple query resolution

## Out of Scope

| Feature | Reason |
|---------|--------|
| External vector databases (Pinecone, Weaviate, Qdrant) | pgvector on PostgreSQL sufficient for current document scale |
| Multi-model LLM routing | Single OpenAI GPT-4o provider for v2.0; abstraction deferred |
| Customer-facing autonomous AI chatbot | AI assists agents only; no autonomous customer-facing decisions |
| Acoustic sentiment analysis (tone, pitch) | Text-only analysis for v2.0; audio analysis deferred |
| Custom NLU model training per tenant | GPT-4o structured output adequate; custom models deferred |
| Auto-ticket creation from copilot | Copilot suggests; agent decides; ticket automation deferred |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| KB-01       | Phase 4 | Pending |
| KB-02       | Phase 4 | Pending |
| KB-03       | Phase 4 | Pending |
| KB-04       | Phase 4 | Pending |
| KB-05       | Phase 4 | Pending |
| KB-06       | Phase 4 | Pending |
| KB-07       | Phase 4 | Pending |
| INTNT-01    | Phase 5 | Pending |
| INTNT-02    | Phase 5 | Pending |
| INTNT-03    | Phase 5 | Pending |
| INTNT-04    | Phase 5 | Pending |
| SENT-01     | Phase 5 | Pending |
| SENT-02     | Phase 5 | Pending |
| SENT-03     | Phase 5 | Pending |
| SENT-04     | Phase 5 | Pending |
| SENT-05     | Phase 5 | Pending |
| ORCH-01     | Phase 6 | Pending |
| ORCH-02     | Phase 6 | Pending |
| ORCH-03     | Phase 6 | Pending |
| ORCH-04     | Phase 6 | Pending |
| ORCH-05     | Phase 6 | Pending |
| ORCH-06     | Phase 6 | Pending |
| CPLT-01     | Phase 6 | Pending |
| CPLT-02     | Phase 6 | Pending |
| CPLT-03     | Phase 7 | Pending |
| CPLT-04     | Phase 7 | Pending |
| CPLT-05     | Phase 7 | Pending |
| RTPIPE-01   | Phase 7 | Pending |
| RTPIPE-02   | Phase 7 | Pending |
| RTPIPE-03   | Phase 7 | Pending |
| RTPIPE-04   | Phase 7 | Pending |

**Coverage:**
- v2 requirements: 31 total
- Mapped to phases: 31
- Unmapped: 0 ✓

---
*Requirements defined: 2026-06-02*
*Last updated: 2026-06-02 after milestone v2.0 initialization*
