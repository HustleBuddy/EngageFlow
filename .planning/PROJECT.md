# EngageFlow

## What This Is

EngageFlow is an enterprise-grade AI-powered multi-tenant customer engagement SaaS platform. It enables businesses to engage customers through voice and video call channels, human agents, AI agents, live streaming transcription, RAG-based knowledge assistance, ticketing, CRM updates, and analytics.

## Core Value

To provide a seamless, high-reliability, and durable business record for every customer voice and video engagement session with real-time AI assistance, streaming transcription, and automated summaries.

## Current Milestone: v2.0 AI Intelligence Layer

**Goal:** Add real-time AI intelligence to the engagement pipeline — intent detection, sentiment analysis, RAG-based knowledge retrieval, AI orchestrator, and live agent copilot with sub-2-second suggestion delivery.

**Target features:**
- Knowledge Base & RAG (document upload, parsing, chunking, pgvector embeddings, semantic search)
- Intent Detection (classify transcript chunks into structured intent categories)
- Sentiment Detection (classify customer emotional state in real time)
- AI Orchestrator (central brain coordinating intent, sentiment, RAG, prompt assembly, response validation)
- Live Agent Copilot (real-time suggestion engine delivering contextual agent guidance)
- Real-Time Streaming Pipeline (live transcript → Kafka → AI Orchestrator → WebSocket → Dashboard <2s)

## Requirements

### Validated

<!-- Brownfield capabilities verified from existing codebase -->
- ✓ [API Gateway routing, authentication enforcement, and tenant resolution] — existing
- ✓ [Workforce authentication, user RBAC, and credentials management] — existing
- ✓ [Engagement session lifecycle creation, session status, and basic queue loading] — existing
- ✓ [Frontend Customer widget and Agent dashboard structures] — existing
- ✓ [Secure Jitsi external meeting iframe adapter framework] — existing
<!-- Milestone v1.0 delivered capabilities -->
- ✓ [Recording Infrastructure: Start/Stop commands, Postgres metadata, MinIO/S3 storage, REST APIs] — v1.0
- ✓ [Transcript Ingestion Pipeline: Deepgram/OpenAI/AssemblyAI stream integration, segment persistence, REST APIs] — v1.0
- ✓ [Transcript Viewer UI: Agent dashboard panels, live speaker separation, search, downloads] — v1.0
- ✓ [AI Summary Service: JSON extraction schema, issue detection, sentiment, action items extraction] — v1.0
- ✓ [Event-Driven Kafka Foundation: lifecycle events for session, recording, transcript, summary] — v1.0
- ✓ [Analytics Foundation Dashboard: Metrics for sessions, duration, coverage, success rates] — v1.0

### Active

<!-- Scope targeted for milestone v2.0: AI Intelligence Layer -->
- [ ] [Knowledge Base & RAG: Document upload, parsing, chunking, embedding via pgvector, semantic search retrieval]
- [ ] [Intent Detection: Real-time classification of transcript segments into structured intent categories]
- [ ] [Sentiment Detection: Real-time customer emotional state classification with confidence scoring]
- [ ] [AI Orchestrator: Central LLM coordination service for intent, sentiment, RAG, prompt assembly, tool calls, response validation]
- [ ] [Live Agent Copilot: Real-time suggestion engine combining transcript + intent + sentiment + KB for agent guidance]
- [ ] [Real-Time Streaming Pipeline: Live transcript → Kafka → AI Orchestrator → WebSocket → Agent Dashboard in <2s]

### Out of Scope

<!-- Explicit boundaries to define constraints and focus -->
- [Self-hosted Speech Models (Whisper, WhisperX, NeMo)] — Deferred; current pipeline uses external STT APIs.
- [Full Downstream CRM/Ticketing Sync] — Deferred to later integration cycles.
- [External Vector Databases (Pinecone, Weaviate, Qdrant)] — pgvector on PostgreSQL is sufficient for current scale; external vector DBs deferred.
- [Multi-model LLM routing with dynamic provider switching] — Single OpenAI GPT-4o provider for v2.0; provider abstraction deferred.
- [Customer-facing AI chatbot (autonomous)] — AI assists agents only; no autonomous customer-facing AI decisions.

## Context

The project is a brownfield multi-repo codebase containing core Java 21 / Spring Boot 3 backend services and a React/TypeScript frontend monorepo using npm workspaces. Milestone v1.0 delivered recording infrastructure, transcript ingestion, agent transcript viewer, AI summaries, Kafka event foundation, and analytics dashboards. The development environment uses Docker Compose to orchestrate local infrastructure (PostgreSQL 16, Redis 7, Confluent Kafka 7.5, and MinIO object storage).

## Constraints

- **Tech Stack**: Backend microservices must use Java 21 and Spring Boot 3 with Clean Hexagonal Architecture. Frontend applications must use React, TypeScript, and Zustand/TanStack Query.
- **AI Stack**: Spring AI with OpenAI GPT-4o for LLM processing, OpenAI Embeddings for vectorization, PostgreSQL + pgvector for vector storage.
- **Microservices Boundary**: New services (`ai-orchestrator`, `knowledge-service`) must remain in the monorepo under `services/` and conform to Clean Hexagonal package structures.
- **Multi-Tenancy**: Every database table, Redis key, object storage path, Kafka header, vector DB namespace/filter, and logging context must strictly enforce tenant isolation (`tenant_id`).
- **Observability**: Performance metrics and telemetry traces must integrate into the OpenTelemetry LGTM stack (Prometheus, Loki, Tempo, Grafana).
- **AI Gateway Rule**: Frontend must never call LLMs directly. All AI processing routes through the AI Orchestrator service.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Use external STT APIs (OpenAI/Deepgram/AssemblyAI) | Fastest path to high-accuracy live transcription before self-hosting. | ✅ Delivered v1.0 |
| Implement recording, transcript, AI summary as independent microservices | Prevents coupling session orchestrator with media processing. | ✅ Delivered v1.0 |
| Introduce Kafka event foundation | Decouples downstream analytics, summaries, notifications from critical paths. | ✅ Delivered v1.0 |
| Use Spring AI + OpenAI GPT-4o for AI Orchestrator | Mature Spring ecosystem integration; GPT-4o offers best balance of quality and speed for copilot use cases. | — Active |
| Use PostgreSQL pgvector for vector storage | Avoids introducing external vector DB complexity; pgvector sufficient for current document scale. | — Active |
| Centralized AI Orchestrator pattern | All LLM calls, intent/sentiment/RAG coordination goes through one service to prevent scattered AI logic. | — Active |
| WebSocket push for real-time copilot delivery | Enables sub-2-second agent-facing suggestion delivery from live transcript events. | — Active |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-06-02 after initialization*
