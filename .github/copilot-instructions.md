# Copilot Instructions - EngageFlow

Before starting any task, refactoring, or generating code, you MUST consult and strictly follow the authoritative engineering contracts and standards in this repository:

1. **Central Engineering Contract**: [.agents/AGENTS.md](.agents/AGENTS.md)
2. **Workflows**: Located under `.agents/workflows/` (e.g., `implement-feature.md`, `create-api.md`)
3. **Skill Modules**: Located under `.agents/skills/` (e.g., `spring-boot-service`, `react-dashboard`)
4. **Architecture & Standards**:
   - Architecture: `docs/architecture/architecture.md`
   - AI Engineering: `docs/architecture/ai-engineering.md`
   - Backend Standards: `docs/standards/backend-standards.md`
   - Frontend Standards: `docs/standards/frontend-standards.md`

## Mandates

- **Scope**: Multi-tenant customer voice/video engagement platform.
- **Tenant Isolation**: Every database query, Redis key, Kafka event, S3 path, Vector filter, and log must use `tenant_id` context.
- **Observability**: Implement structured logging with `tenantId` and `correlationId`, metrics, and tracing.
- **Data Protection**: Never store or log customer PII, transcripts, prompts, or credentials.
