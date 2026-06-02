# EngageFlow

## What This Is

EngageFlow is an enterprise-grade AI-powered multi-tenant customer engagement SaaS platform. It enables businesses to engage customers through voice and video call channels, human agents, AI agents, live streaming transcription, RAG-based knowledge assistance, ticketing, CRM updates, and analytics.

## Core Value

To provide a seamless, high-reliability, and durable business record for every customer voice and video engagement session with real-time AI assistance, streaming transcription, and automated summaries.

## Requirements

### Validated

<!-- Inferred from the existing brownfield codebase mapped in the repository -->
- ✓ [API Gateway routing, authentication enforcement, and tenant resolution] — existing
- ✓ [Workforce authentication, user RBAC, and credentials management] — existing
- ✓ [Engagement session lifecycle creation, session status, and basic queue loading] — existing
- ✓ [Frontend Customer widget and Agent dashboard structures] — existing
- ✓ [Secure Jitsi external meeting iframe adapter framework] — existing

### Active

<!-- Scope targeted for the current project milestone (Phase 2 Goal) -->
- [ ] [Sprint 1: Recording Infrastructure (Start/Stop commands, Postgres Metadata entity, MinIO/S3 object storage, REST APIs)]
- [ ] [Sprint 2: Transcript Ingestion Pipeline (Deepgram/OpenAI/AssemblyAI stream integration, segment-level persistence, REST APIs)]
- [ ] [Sprint 3: Transcript Viewer UI (Agent dashboard panels for Active Call, Context, Transcript, and Timeline; live speaker separation, search, downloads)]
- [ ] [Sprint 4: AI Summary Service (JSON extraction schema, issue detection, sentiment, action items extraction)]
- [ ] [Sprint 5: Event-Driven Kafka Foundation (lifecycle events for session, recording, transcript, summary)]
- [ ] [Sprint 6: Analytics Foundation Dashboard (Metrics for sessions, duration, coverage, success rates)]

### Out of Scope

<!-- Explicit boundaries to define constraints and focus -->
- [Self-hosted Speech Models (Whisper, WhisperX, NeMo)] — Deferred to future phases; Phase 2 utilizes external high-efficiency STT APIs (OpenAI/Deepgram/AssemblyAI) for faster execution.
- [Full Downstream CRM/Ticketing Sync] — Deferred to later integration cycles.

## Context

The project is a brownfield multi-repo codebase containing core Java 21 / Spring Boot 3 backend services and a React/TypeScript frontend monorepo using npm workspaces. The development environment uses Docker Compose to orchestrate local infrastructure backing systems (PostgreSQL 16, Redis 7, Confluent Kafka 7.5, and MinIO object storage).

## Constraints

- **Tech Stack**: Backend microservices must use Java 21 and Spring Boot 3 with Clean Hexagonal Architecture. Frontend applications must use React, TypeScript, and Zustand/TanStack Query.
- **Microservices Boundary**: New services (`recording-service`, `transcript-service`, `ai-summary-service`) must remain in the monorepo under `services/` and conform to Clean Hexagonal package structures.
- **Multi-Tenancy**: Every database table, Redis key, object storage path, Kafka header, vector DB filter, and logging context must strictly enforce tenant isolation (`tenant_id`).
- **Observability**: Performance metrics and telemetry traces must integrate into the OpenTelemetry LGTM stack (Prometheus, Loki, Tempo, Grafana).

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Use external STT APIs (OpenAI/Deepgram/AssemblyAI) for Sprint 2 | Fastest path to achieve high-accuracy live transcription before self-hosting. | — Pending |
| Implement `recording-service`, `transcript-service`, and `ai-summary-service` as independent microservices | Prevents coupling core session orchestrator logic with media processing workloads. | — Pending |
| Introduce Kafka in Sprint 5 | Decouples downstream analytics, summaries, and notifications from critical call request/response paths. | — Pending |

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
