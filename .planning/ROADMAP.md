# Roadmap: EngageFlow v2.0 AI Intelligence Layer

## Overview

The EngageFlow v2.0 roadmap builds the AI intelligence layer on top of the existing recording, transcription, and analytics foundation. It implements knowledge base ingestion with RAG retrieval, real-time intent and sentiment detection, a centralized AI orchestrator, live agent copilot suggestions, and a WebSocket-powered real-time streaming pipeline for sub-2-second agent assistance.

## Phases

- [ ] **Phase 4: Knowledge Base & RAG Foundation** - Build document ingestion, chunking, pgvector embeddings, and semantic search.
- [ ] **Phase 5: Intent & Sentiment Detection** - Classify transcript segments for intent and customer emotional state via GPT-4o structured output.
- [ ] **Phase 6: AI Orchestrator & Copilot Engine** - Build centralized AI coordination service with copilot suggestion generation.
- [ ] **Phase 7: Agent Dashboard AI Panels & Real-Time Pipeline** - Add AI copilot, intent, sentiment, and knowledge panels to dashboard with WebSocket real-time delivery.

## Phase Details

### Phase 4: Knowledge Base & RAG Foundation

**Goal**: Build the Knowledge Service — document upload, parsing, chunking, embedding generation via OpenAI, pgvector storage, and semantic similarity search. This is the foundation that prevents copilot hallucination.
**Depends on**: v1.0 infrastructure (PostgreSQL, Kafka)
**Requirements**: KB-01, KB-02, KB-03, KB-04, KB-05, KB-06, KB-07
**Success Criteria** (what must be TRUE):

  1. User can upload a PDF/TXT/DOCX document via `POST /kb/documents` and see it transition through PENDING → PROCESSING → ACTIVE status.
  2. Uploaded document is automatically chunked, embedded via OpenAI text-embedding-3-small, and stored in pgvector with tenant isolation.
  3. User can perform semantic search via `POST /kb/search` and receive relevant chunks ranked by cosine similarity.
  4. Search results include citation metadata (source document, section, audience tag).
  5. Multi-tenant isolation verified: Tenant A's documents are never returned in Tenant B's search results.

**Plans**: 2 plans
Plans:
**Wave 1**

- [ ] 04-01: Implement Knowledge Service domain, pgvector schema, document upload REST API, and document parsing/chunking pipeline.

**Wave 2** *(blocked on Wave 1 completion)*

- [ ] 04-02: Implement OpenAI embedding generation, pgvector storage adapter, semantic search endpoint, and citation metadata tracking.

---

### Phase 5: Intent & Sentiment Detection

**Goal**: Add real-time intent classification and sentiment detection using GPT-4o structured output. Each transcript segment is analyzed for conversation purpose and customer emotional state.
**Depends on**: Phase 4 (for RAG integration later), existing Kafka infrastructure
**Requirements**: INTNT-01, INTNT-02, INTNT-03, INTNT-04, SENT-01, SENT-02, SENT-03, SENT-04, SENT-05
**Success Criteria** (what must be TRUE):

  1. Transcript segment consumed from Kafka produces a structured intent result (intent label, confidence, reason) via GPT-4o.
  2. Transcript segment consumed from Kafka produces a structured sentiment result (sentiment label, score) via GPT-4o.
  3. Intent and sentiment results are published as `intent.detected` and `sentiment.detected` Kafka events.
  4. Agent Dashboard displays a real-time color-coded customer mood indicator (green/yellow/red).
  5. All LLM responses validated against domain enums before persistence.

**Plans**: 2 plans

Plans:

- [ ] 05-01: Implement intent classification use case with Spring AI ChatClient, structured output, Kafka consumer/producer, and PostgreSQL persistence.
- [ ] 05-02: Implement sentiment detection use case with Spring AI, Kafka pipeline, PostgreSQL persistence, and Agent Dashboard mood indicator component.

---

### Phase 6: AI Orchestrator & Copilot Engine

**Goal**: Build the centralized AI Orchestrator service that coordinates intent, sentiment, RAG retrieval, prompt assembly, and copilot suggestion generation. This is the brain of the intelligence layer.
**Depends on**: Phase 4 (Knowledge Service), Phase 5 (Intent & Sentiment)
**Requirements**: ORCH-01, ORCH-02, ORCH-03, ORCH-04, ORCH-05, ORCH-06, CPLT-01, CPLT-02
**Success Criteria** (what must be TRUE):

  1. AI Orchestrator consumes transcript events and coordinates parallel intent, sentiment, and RAG retrieval.
  2. Copilot suggestion generated from combined context (transcript + intent + sentiment + KB articles) with source attribution.
  3. All LLM responses validated against domain schemas; invalid responses rejected with safe defaults.
  4. Redis caching prevents duplicate LLM calls for similar transcript patterns within the same session.
  5. System degrades gracefully when OpenAI API is unavailable (returns safe fallback, does not crash).

**Plans**: 2 plans

Plans:

- [ ] 06-01: Implement AI Orchestrator service — coordination pipeline, prompt assembly, response validation, and fallback handling.
- [ ] 06-02: Implement copilot suggestion engine — context assembly, KB-grounded suggestions, source attribution, Redis caching, and rate limiting.

---

### Phase 7: Agent Dashboard AI Panels & Real-Time Pipeline

**Goal**: Add AI Copilot, Intent, Sentiment, and Knowledge Source panels to the Agent Dashboard with WebSocket real-time delivery achieving sub-2-second latency.
**Depends on**: Phase 6 (AI Orchestrator & Copilot)
**Requirements**: CPLT-03, CPLT-04, CPLT-05, RTPIPE-01, RTPIPE-02, RTPIPE-03, RTPIPE-04
**Success Criteria** (what must be TRUE):

  1. Agent Dashboard displays AI Copilot panel with suggested response text, confidence score, and source KB article.
  2. Agent Dashboard displays real-time intent classification and sentiment indicator alongside copilot suggestions.
  3. Copilot suggestions delivered via WebSocket STOMP push within 2 seconds of transcript segment ingestion.
  4. All AI processing stages emit Kafka events (intent.detected, sentiment.detected, knowledge.retrieved, copilot.suggestion.generated).
  5. Dashboard panels update live during active calls without full page refresh.

**Plans**: 2 plans

Plans:

- [ ] 07-01: Implement WebSocket STOMP infrastructure, AI event subscription endpoints, and real-time Kafka-to-WebSocket bridge.
- [ ] 07-02: Build Agent Dashboard AI panels — Copilot Suggestion Panel, Intent Display, Sentiment Indicator, Knowledge Sources, and live-update integration.

---

## Progress

**Execution Order:**
Phases execute in numeric order: 4 → 5 → 6 → 7

| Phase | Plans Complete | Status |
|-------|----------------|--------|
| 4. Knowledge Base & RAG Foundation | 0/2 | ⏳ Pending |
| 5. Intent & Sentiment Detection | 0/2 | ⏳ Pending |
| 6. AI Orchestrator & Copilot Engine | 0/2 | ⏳ Pending |
| 7. Agent Dashboard AI Panels & Real-Time Pipeline | 0/2 | ⏳ Pending |
