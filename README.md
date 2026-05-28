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

EngageFlow provides a fully configured local docker-based environment, enabling you to launch database instances, event brokers, local S3 storage, and a complete observability pipeline with a single command.

### 1. Prerequisites
Ensure you have the following installed on your host machine:
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (v20.10 or later)
- Docker Compose (v2.0 or later)
- GNU Make (optional, but highly recommended for utility commands)

### 2. Spinning Up the Stack
To start the entire core data and observability stack in the background, run:
```bash
make up
```
If you do not have `make` installed, use Docker Compose directly:
```bash
docker-compose up -d
```

### 3. Service Port Mapping & Access Info

Once the stack is running, services are mapped to your local host on the following ports:

| Service | Port (Host) | Default Credentials | Description |
| --- | --- | --- | --- |
| **PostgreSQL** | `5432` | `engageflow` / `engageflow_secure_password` | Master transactional database (`engageflow_db`) |
| **Redis** | `6379` | *None (Passwordless local)* | Session presence, queue tracking, and live memory |
| **Kafka Broker** | `29092` | *None* | Transactional event-driven lifecycle facts broker |
| **Minio API** | `9000` | `engageflow_admin` / `engageflow_secure_secret` | S3-compatible Object Storage for recordings & PDFs |
| **Minio Console** | `9001` | `engageflow_admin` / `engageflow_secure_secret` | Web-based Object Storage administration browser |
| **Prometheus** | `9090` | *None* | Metrics polling aggregator |
| **Loki** | `3100` | *None* | Structured application log aggregator |
| **Tempo** | `3200` | *None* | Distributed tracing aggregator API |
| **Grafana** | `3000` | `admin` / `admin` | Auto-loaded with Prometheus, Loki, & Tempo datasources |

### 4. Essential Utility Commands

Use the following commands (defined in the `Makefile`) to inspect and manage your running infrastructure:

*   **View Status & Health:**
    ```bash
    make status
    ```
*   **Show Log Streams:**
    ```bash
    make logs
    ```
*   **Display Dashboard Endpoints:**
    ```bash
    make observability
    ```
*   **Connect to PostgreSQL Client Shell:**
    ```bash
    make shell-db
    ```
*   **Connect to Redis Command Line:**
    ```bash
    make shell-redis
    ```
*   **Stop Infrastructure (Retaining Volumes):**
    ```bash
    make down
    ```
*   **Wipe Out All Storage Volumes & Start Fresh:**
    ```bash
    make clean
    ```


