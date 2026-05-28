# EngageFlow

EngageFlow is an enterprise-grade AI-powered customer engagement platform for voice/video customer sessions, human agent workflows, AI voice agents, live transcription, AI summaries, RAG-based knowledge assistance, ticketing, analytics, and compliance.

## Engineering Source of Truth

- [.agents/AGENTS.md](.agents/AGENTS.md)
- [Architecture](docs/architecture/architecture.md)
- [AI Engineering](docs/architecture/ai-engineering.md)
- [Backend Standards](docs/standards/backend-standards.md)
- [Frontend Standards](docs/standards/frontend-standards.md)
- [.agents/workflows](.agents/workflows)
- [.agents/skills](.agents/skills)

## Core Stack

- Java 21, Spring Boot 3
- React, TypeScript, Tailwind
- PostgreSQL, Redis, Kafka
- AWS, Docker, Kubernetes
- Jitsi
- AI/LLM orchestration, RAG, STT, TTS

## Agent Instructions

Before implementing any feature, AI coding agents must read `.agents/AGENTS.md`, the relevant workflow, and the relevant skill modules. All code must preserve clean architecture, tenant isolation, observability, security, and production readiness.

## Local Infrastructure Quickstart

EngageFlow provides a unified, production-like local development stack including PostgreSQL, Redis, Kafka, MinIO, and a complete OpenTelemetry observability pipeline (LGTM stack).

For a deep dive into platform topology, port mappings, microservice debugging, and troubleshooting, read the **[Comprehensive Local Development Setup Guide](docs/local-development-setup.md)**.

### 1. Unified Setup in 3 Commands

Bootstrap your environment natively (copies variables and builds backend artifacts):
```bash
make bootstrap
```

Launch the backing infrastructure services in the background (databases + brokers + metrics):
```bash
make infra
```

Review mapped service ports, metrics dashboards, and administrator credentials:
```bash
make info
```

### 2. Stack Control Sheet

*   **Launch Full Service Stack (Containers):** `make up`
*   **Inspect Running Containers & Health:** `make status`
*   **Follow Application Logging Streams:** `make logs`
*   **Wipe Out Databases & Start Fresh:** `make clean`
*   **Interactive PostgreSQL Client CLI:** `make shell-db`
*   **Interactive Redis Client CLI:** `make shell-redis`



