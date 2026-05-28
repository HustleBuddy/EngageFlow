# Workflow: implement-usecase

This workflow defines the mandatory, step-by-step procedure for developer agents and engineers when registering, extending, or implementing a new business use case (such as Insurance Claims, Healthcare Triage, or EdTech Enrollment) onto the EngageFlow platform, ensuring multi-domain extensibility and strict compliance.

---

## 1. Prerequisites & Design Assessment
Before writing any code, execute the following assessment steps:
1. **Define Intent Enum**: Add a new resource code to the active session intent enums (e.g., `INSURANCE_CLAIMS_SUPPORT` in `EngagementSessionIntent.java`).
2. **Review Domain Boundaries**: Confirm that the new use case belongs strictly to the transactional, event-driven, or media boundaries defined in `.agents/AGENTS.md`. Do not invent unnecessary standalone microservices.
3. **Analyze Tenant Policies**: Determine if the new use case introduces new PII compliance mandates (e.g., HIPAA for Healthcare or GDPR for high-value retail consent profiles).

---

## 2. Ingestion & RAG Configuration
If the new use case requires custom domain RAG or knowledge-base answers:
1. **Define Document Metadata Filters**: Add the new domain tags to the `kb_documents` and `kb_chunks` schemas in the Knowledge Service.
2. **Assign Visibility Scope**: Specify whether chunks are restricted to the live assistant widget or are open to automated AI-bot responses.
3. **Register Embedding Context**: Verify that the new domain documents are embedded using the active embedding model version defined in `docs/architecture/ai-engineering.md`.

---

## 3. Register Verification Steps
If the use case introduces custom document scans or image check procedures:
1. **Update Verification Step Enum**: Add the new step key (e.g., `DAMAGE_IMAGE_ANALYSIS`, `INSURANCE_CARD_OCR`) to the `VerificationStepType` database-mapping enum.
2. **Provide Adapter Isolation**: Build isolated client adapters for external check providers under `adapter/out/validation/`. Never mix validation service logic directly with the core `SessionService`.
3. **Wire in Configuration Matrix**: Map the new verification steps to the Tenant Domain Config in the `tenant-service` cache so they trigger automatically when a session of that specific intent is initiated.

---

## 4. Prompt Engineering & Contract Verification
For any custom AI Orchestration or summarization tasks required by this use case:
1. **Register Prompt Template**: Create a versioned prompt template inside the AI Orchestrator prompt repository. Ensure it has a unique key and an immutable version tag (e.g., `insurance_damage_estimator.2026-05-28.1`).
2. **Define Output JSON Schema**: Write a dedicated, strict JSON Schema for the expected LLM structured output.
3. **Implement Validator Hook**: Add a schema validation check to the AI Orchestrator client layer to guarantee all incoming candidate JSONs match the contract before database persistence or agent presentation.

---

## 5. Security & Observability Setup
1. **KMS Key Mappings**: Register KMS encryption rules in the Compliance Service for any newly introduced sensitive payload fields to ensure envelope encryption at rest.
2. **Structured Logging**: Ensure all custom controllers, adapters, and consumers emit structured logs containing `tenantId`, `sessionId`, and `correlationId`.
3. **Custom Metrics**: Wire custom Prometheus counters or gauges to measure success rates and processing durations for the newly added verification steps.

---

## 6. Testing & Compliance Validation
1. **Multi-Tenant Isolation Tests**: Write a unit test ensuring that data or configurations from a tenant using the new use case do not leak to other tenants.
2. **JSON Schema Mock Tests**: Test AI Orchestrator schema repair logic against mocked malformed outputs from the newly registered prompt.
3. **Outbox Event Tests**: Assert that the successful completion of the new workflow steps persists transactionally to the outbox database, emitting correct Kafka event payloads.
