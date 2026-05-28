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

