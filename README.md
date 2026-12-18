# EngageFlow

[![EngageFlow CI](https://github.com/HustleBuddy/EngageFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/HustleBuddy/EngageFlow/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-orange.svg)
![Spring Boot 3](https://img.shields.io/badge/Spring%20Boot-3.2-brightgreen.svg)
![React 18](https://img.shields.io/badge/React-18%20%2B%20TypeScript-blue.svg)
![Kafka](https://img.shields.io/badge/Apache-Kafka-black.svg)
![Redis](https://img.shields.io/badge/Redis-Cache%20%26%20Presence-red.svg)
![OpenTelemetry](https://img.shields.io/badge/Observability-OpenTelemetry%20LGTM-purple.svg)

**EngageFlow** is an enterprise-grade, multi-tenant **AI-powered customer engagement platform** for voice and video sessions, human agent escalation, live transcription, AI call summaries, RAG-based knowledge assistance, and full-stack observability.

---

## System Architecture

```mermaid
flowchart TB
    Customer["Customer Widget (:3001)"] --> Gateway["API Gateway (:8080)<br/>Auth · Tenant Resolver · Redis Rate Limiter"]
    Agent["Agent Dashboard (:3002)"] --> Gateway

    Gateway --> Auth["Auth Service (:8081)"]
    Gateway --> Session["Session Service (:8082)"]
    Gateway --> Recording["Recording Service"]
    Gateway --> Transcript["Transcript Service"]
    Gateway --> AISummary["AI Summary Service"]
    Gateway --> Analytics["Analytics Service"]

    Session --> Postgres[("PostgreSQL")]
    Session --> Redis[("Redis")]
    Session --> Kafka[("Apache Kafka")]
    Auth --> Postgres
    Auth --> Redis
    Recording --> MinIO[("MinIO / S3")]
    Transcript --> Kafka
    AISummary --> Kafka
    Analytics --> Kafka

    Customer --> Jitsi["Jitsi Meet"]
    Agent --> Jitsi
```

---

## Core Services & Engineering Highlights

| Component | Stack & Responsibilities |
| :--- | :--- |
| **`api-gateway`** | Spring Cloud Gateway routing, tenant context propagation, Redis-backed rate limiting |
| **`auth-service`** | Multi-tenant JWT auth, refresh token rotation, RBAC, Redis token caching, Flyway migrations |
| **`session-service`** | Engagement session lifecycle, Jitsi JWT generation, idempotent state transitions, Kafka domain events |
| **`transcript-service`** | Real-time speech-to-text pipeline (`DeepgramSttAdapter`), live transcript segment persistence |
| **`ai-summary-service`** | Event-driven post-call LLM summarization & RAG knowledge workflows |
| **`recording-service`** | Session recording lifecycle & S3/MinIO object storage integration |
| **`analytics-service`** | Kafka-fed tenant engagement metrics & read-model aggregation |
| **`web/`** | React 18 + TypeScript + Tailwind monorepo (`customer-widget`, `agent-dashboard`, shared packages) |
| **Observability** | OpenTelemetry traces → Tempo, Prometheus metrics, Loki structured logs, Grafana dashboards |

**Key Architectural Patterns:**
- **Hexagonal Architecture (Ports & Adapters):** Strict domain/application isolation across all microservices (`domain`, `application/usecase`, `application/port`, `adapter/in`, `adapter/out`).
- **Multi-Tenant Isolation:** Every API request, database entity, Redis key, Kafka event, and storage object is scoped by verified `tenant_id`.
- **Event-Driven Choreography:** Synchronous REST commands for low-latency session control; Apache Kafka topics for asynchronous transcription, AI summarization, and analytics fan-out.
- **Internationalization (i18n / RTL) & WCAG AA Accessibility:** Both `customer-widget` and `agent-dashboard` support English (LTR) and Arabic (RTL) via `react-i18next` with automatic `<html dir/lang>` syncing, CSS logical properties (`ms-*`, `pe-*`, `start-*`, `border-s`), skip-to-content navigation, semantic landmarks, and `aria-live` status announcements.

---

## Quickstart (Local Development)

EngageFlow provides a unified Docker Compose + Makefile environment with PostgreSQL, Redis, Kafka, MinIO, and the OpenTelemetry LGTM observability stack. See the **[Comprehensive Local Development Setup Guide](docs/local-development-setup.md)** for full port mappings and troubleshooting.

```bash
# 1. Bootstrap environment & compile backend services
make bootstrap

# 2. Start backing infrastructure (Postgres, Redis, Kafka, MinIO, LGTM)
make infra

# 3. Inspect service ports and dashboards (Grafana :3000, Prometheus :9090)
make info
```

### Common Commands
- **Start full containerized stack:** `make up`
- **Build & test all backend modules:** `mvn test`
- **Run web apps locally:** `cd web && npm ci && npm run dev:widget` / `npm run dev:dashboard`
- **Inspect containers & logs:** `make status` / `make logs` / `make clean`

### End-to-End Video Call Verification
1. Open the **Customer Widget** at `http://localhost:3001/` and the **Agent Dashboard** at `http://localhost:3002/`.
2. Sign in to the Agent Dashboard (e.g., `agent@company.com` / `admin`).
3. In the Customer Widget, click **Start Consultation** → **Video Call**, enter a name, and copy the **Session Reference ID**.
4. Paste the Session ID into **"Load Real Session (Local Dev)"** on the Agent Dashboard and click **Accept Engagement Call** to join the synchronized Jitsi room.

---

## Documentation & Engineering Standards

- [System Architecture](docs/architecture/architecture.md)
- [AI & RAG Engineering](docs/architecture/ai-engineering.md)
- [Backend Standards](docs/standards/backend-standards.md)
- [Frontend Standards](docs/standards/frontend-standards.md)
- [Local Development Setup](docs/local-development-setup.md)
- [Engineering Contract & Agent Rules](.agents/AGENTS.md)
