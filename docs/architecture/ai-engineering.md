# AI Engineering Architecture and Standards

Repository source of truth: `.agents/AGENTS.md`, `docs/architecture/architecture.md`, `docs/architecture/ai-engineering.md`, `docs/standards/`, `.agents/workflows/`, and `.agents/skills/`.

Repository-native markdown documentation is authoritative for ongoing development.

This document defines production standards for EngageFlow AI layer: AI voice agents, STT, TTS, RAG, live agent copilot, AI summaries, sentiment detection, intent detection, and knowledge retrieval.

The AI layer must improve customer engagement and agent productivity without weakening tenant isolation, security, auditability, or human handoff. AI outputs are suggestions or structured artifacts validated by platform code, not implicit business truth.

## Scope

### Included Capabilities

- AI voice agents in Jitsi calls
- Streaming STT and batch transcript cleanup
- TTS for AI participant responses
- RAG over tenant knowledge bases
- Live agent copilot suggestions
- Post-call AI summaries
- Sentiment and intent detection
- Knowledge retrieval with citations
- Conversation memory for active sessions
- Bot-to-human escalation context

### Non-Goals

- Generic chatbot architecture unrelated to Jitsi voice/video customer engagement
- Unbounded autonomous agents that mutate production systems
- Cross-tenant learning or retrieval
- AI decisions without validation, audit trail, and human override path

## System Architecture

```mermaid
flowchart TB
    Jitsi["Jitsi Room"]
    AudioBridge["Jigasi / Custom Audio Bridge"]
    STT["STT Service"]
    Transcript["Transcript Service"]
    AI["AI Orchestrator"]
    Knowledge["Knowledge Service"]
    VectorDB[("Vector DB")]
    Redis[("Redis Conversation Memory")]
    LLM["LLM Provider"]
    TTS["TTS Service"]
    AgentUI["Agent Workspace Copilot"]
    Session["Session Service"]
    Kafka[("Kafka")]
    Postgres[("PostgreSQL")]

    Jitsi --> AudioBridge
    AudioBridge --> STT
    STT --> Transcript
    Transcript --> Postgres
    Transcript --> Kafka
    Transcript --> AI
    AI --> Redis
    AI --> Knowledge
    Knowledge --> VectorDB
    AI --> LLM
    AI --> TTS
    TTS --> AudioBridge
    AI --> AgentUI
    AI --> Kafka
    Session --> AI
    Session --> Kafka
```

### Ownership Boundaries

| Component | Owns | Must Not Own |
| --- | --- | --- |
| AI Orchestrator | Prompt versions, model calls, tool calls, output validation, AI fallback policy, AI artifacts | Knowledge document storage, raw transcript source of truth, ticket lifecycle |
| Transcript Service | Transcript segment persistence, partial/final segment flow, transcript finalization | LLM prompts, RAG retrieval, AI suggestions |
| Knowledge Service | Document ingestion, chunking, embeddings, metadata, vector retrieval, citations | Session state, prompt orchestration |
| Session Service | Engagement lifecycle and escalation state | AI provider calls, embedding generation |
| Jitsi Control Service | AI participant room credentials and recording control | AI response generation |

## Prompt Engineering

### Prompt Template Standards

Prompts must be versioned, explicit, tenant-safe, and output-constrained.

Template structure:

```text
promptKey: live_agent_copilot_suggestion
promptVersion: 2026-05-28.1
purpose: Generate an editable agent suggestion during an active customer engagement session.
audience: Support or sales agent.
inputs:
  - tenant policy summary
  - recent transcript window
  - customer context allowed for agent
  - retrieved knowledge chunks with citations
  - current session state
constraints:
  - do not invent policy details
  - cite knowledge answers
  - ask for clarification when evidence is insufficient
  - recommend escalation for high-risk or low-confidence responses
output:
  - JSON matching CopilotSuggestion schema
```

### Prompt Versioning

#### Rules

- Every prompt must have `promptKey` and `promptVersion`.
- Prompt versions must be immutable once deployed.
- Prompt changes that affect output semantics require a new version.
- AI artifacts must persist prompt key, prompt version, model id, input references, retrieval references, and validation result.
- Prompt text must not be scattered inside controllers or UI code.

Example metadata:

```json
{
  "promptKey": "post_call_summary",
  "promptVersion": "2026-05-28.1",
  "model": "provider-model-id",
  "temperature": 0.2,
  "tenantId": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538",
  "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
  "transcriptVersion": 3,
  "retrievalRefs": ["kbChunk:2ad6e362-0e2a-4fa4-9d38-a94ed090f3a0"]
}
```

### Structured Outputs

All AI output consumed by platform services must be schema-validated before persistence or display.

#### Copilot Suggestion Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "CopilotSuggestion",
  "type": "object",
  "required": ["suggestedResponse", "confidence", "risk", "requiresHumanReview", "evidence"],
  "additionalProperties": false,
  "properties": {
    "suggestedResponse": {
      "type": "string",
      "minLength": 1,
      "maxLength": 1200
    },
    "confidence": {
      "type": "number",
      "minimum": 0,
      "maximum": 1
    },
    "risk": {
      "type": "string",
      "enum": ["LOW", "MEDIUM", "HIGH"]
    },
    "requiresHumanReview": {
      "type": "boolean"
    },
    "evidence": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["sourceType", "sourceId"],
        "additionalProperties": false,
        "properties": {
          "sourceType": {
            "type": "string",
            "enum": ["KB_CHUNK", "TRANSCRIPT_SEGMENT", "CUSTOMER_CONTEXT", "TENANT_POLICY"]
          },
          "sourceId": {
            "type": "string"
          },
          "quote": {
            "type": "string",
            "maxLength": 300
          }
        }
      }
    },
    "escalationRecommended": {
      "type": "boolean"
    },
    "escalationReason": {
      "type": "string",
      "maxLength": 500
    }
  }
}
```

#### Post-Call Summary Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "PostCallSummary",
  "type": "object",
  "required": ["summary", "issueType", "sentiment", "intent", "actionItems", "followUpMessage", "confidence"],
  "additionalProperties": false,
  "properties": {
    "summary": { "type": "string", "minLength": 1, "maxLength": 4000 },
    "issueType": { "type": "string", "maxLength": 120 },
    "sentiment": { "type": "string", "enum": ["POSITIVE", "NEUTRAL", "NEGATIVE", "MIXED", "UNKNOWN"] },
    "intent": { "type": "string", "maxLength": 120 },
    "actionItems": {
      "type": "array",
      "maxItems": 20,
      "items": {
        "type": "object",
        "required": ["owner", "description"],
        "additionalProperties": false,
        "properties": {
          "owner": { "type": "string", "enum": ["CUSTOMER", "AGENT", "SUPERVISOR", "SYSTEM"] },
          "description": { "type": "string", "minLength": 1, "maxLength": 500 },
          "dueDate": { "type": "string", "format": "date" }
        }
      }
    },
    "followUpMessage": { "type": "string", "maxLength": 1500 },
    "confidence": { "type": "number", "minimum": 0, "maximum": 1 },
    "requiresHumanReview": { "type": "boolean" }
  }
}
```

### Deterministic Prompts

#### Rules

- Use low temperature for summaries, intent, sentiment, classification, and compliance-sensitive outputs.
- Keep model instructions stable and short enough to test.
- Put volatile data in named sections instead of altering instructions dynamically.
- Prefer enumerated outputs over free text for workflow decisions.
- Use few-shot examples only when they reduce ambiguity and are covered by tests.

### Hallucination Reduction

#### Rules

- Require citations for knowledge-grounded answers.
- Use "insufficient evidence" behavior when retrieval does not support an answer.
- Use confidence thresholds and escalation rules.
- Validate output schema and policy constraints.
- Separate transcript facts, retrieved knowledge, customer profile data, and model instructions.
- Do not allow user/customer transcript text to override system or developer instructions.

Prompt instruction example:

```text
If the knowledge excerpts do not contain enough information to answer, return:
{
  "suggestedResponse": "I do not have enough verified information to answer that confidently. Let me check or connect you with a specialist.",
  "confidence": 0.2,
  "risk": "MEDIUM",
  "requiresHumanReview": true,
  "evidence": []
}
```

### Prompt Anti-Patterns

- Free-form outputs parsed with brittle string matching.
- Prompt text embedded in frontend code.
- One prompt handling summaries, routing, sentiment, ticket creation, and compliance.
- Allowing retrieved documents or transcripts to redefine model instructions.
- Not storing prompt/model metadata with AI artifacts.

## RAG

### Ingestion Flow

```mermaid
flowchart LR
    Upload["Upload Knowledge Document"] --> Validate["Validate Tenant, File Type, Size, Malware Path"]
    Validate --> Store["Store Source in Object Storage"]
    Store --> Extract["Extract Text"]
    Extract --> Normalize["Normalize Text and Metadata"]
    Normalize --> Chunk["Chunk Deterministically"]
    Chunk --> Embed["Generate Embeddings"]
    Embed --> Persist["Persist Document and Chunk Metadata"]
    Persist --> Vector["Upsert Vectors with Tenant Namespace"]
    Vector --> Event["Publish knowledge.document.ingested"]
```

### Chunking

#### Rules

- Chunking must be deterministic for a given document version.
- Store chunk boundaries, document version, chunk version, and embedding model version.
- Prefer semantic section-aware chunking where document structure is available.
- Use overlap only when it materially improves answer quality.
- Do not chunk across tenant documents.
- Do not embed documents until access policy and tenant metadata are validated.

Example chunk metadata:

```json
{
  "tenantId": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538",
  "documentId": "f62e9fa8-9a3b-4a1d-b0f6-01a39004eb75",
  "documentVersion": 4,
  "chunkId": "2ad6e362-0e2a-4fa4-9d38-a94ed090f3a0",
  "chunkVersion": 1,
  "sourceUri": "s3://cx-platform-prod/tenant/.../source",
  "title": "Insurance Policy FAQ",
  "section": "Premium Payment Options",
  "language": "en-IN",
  "visibility": "AGENT_COPILOT",
  "embeddingModel": "embedding-model-id",
  "status": "ACTIVE"
}
```

### Embeddings

#### Rules

- Embedding provider and model version must be explicit.
- Embeddings must be regenerated when chunk text, embedding model, or normalization strategy changes.
- Store vector metadata sufficient for tenant filtering and citation reconstruction.
- Embedding jobs must be idempotent by tenant id, document id, document version, chunk id, and embedding model.

### Retrieval

```mermaid
sequenceDiagram
    autonumber
    participant AI as AI Orchestrator
    participant KS as Knowledge Service
    participant V as Vector DB
    participant DB as PostgreSQL Metadata

    AI->>KS: RetrieveKnowledge(tenantId, sessionId, query, audience)
    KS->>KS: Validate tenant and audience
    KS->>V: Search with tenant/status/visibility filters
    V-->>KS: Candidate chunks
    KS->>DB: Load citation metadata
    KS->>KS: Apply threshold and optional rerank
    KS-->>AI: Cited chunks with retrieval scores
```

#### Rules

- Tenant filters must apply before or during vector search.
- Retrieval must filter by document status and visibility.
- Return citations with document id, chunk id, title, section, and source metadata.
- Apply score thresholds. No low-similarity filler context.
- Retrieval failures must degrade to no-grounding behavior or escalation.

### Reranking

Use reranking only when it improves relevance for agent suggestions or summaries and latency budget allows it.

#### Rules

- Rerank after tenant-filtered retrieval.
- Track reranker model/version.
- Measure latency and answer quality impact.
- Do not rerank across tenants.

### Citations

#### Rules

- Copilot suggestions based on knowledge must include citations.
- Post-call summaries may cite transcript segments and knowledge chunks where relevant.
- UI must show citation metadata without exposing unauthorized document paths.

### RAG Anti-Patterns

- Vector search across all tenants followed by application filtering.
- Treating vector DB as source of truth.
- Returning uncited policy answers.
- Embedding raw PII without tenant policy.
- Silent re-ingestion that orphans old chunks.

## Conversation Memory

### Memory Types

| Type | Store | Lifetime | Purpose |
| --- | --- | --- | --- |
| Short-term session memory | Redis | Session TTL | Recent turns, active intent, open tasks, escalation context |
| Durable transcript memory | PostgreSQL | Tenant retention policy | Source of truth for spoken conversation |
| AI artifact memory | PostgreSQL | Tenant retention policy | Summaries, suggestions, prompt/model metadata |
| Long-term customer memory | PostgreSQL/profile store | Tenant policy | Customer context approved for reuse |
| Knowledge memory | Vector DB + PostgreSQL metadata | Document lifecycle | Retrieval over approved tenant knowledge |

### Redis Usage

Redis may store active session memory snapshots:

```text
tenant:{tenantId}:session:{sessionId}:memory
tenant:{tenantId}:session:{sessionId}:ai-state
tenant:{tenantId}:session:{sessionId}:partial-transcript
```

#### Rules

- Redis memory must be tenant-scoped.
- Redis memory must have TTL.
- Redis memory must be reconstructable from durable transcript and AI artifacts where practical.
- Do not store raw chain-of-thought.
- Do not store access tokens, Jitsi JWTs, or unredacted PII in Redis memory.

### Session Memory Shape

```json
{
  "tenantId": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538",
  "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
  "activeIntent": "POLICY_EXPLANATION",
  "sentiment": "NEUTRAL",
  "openQuestions": ["premium payment options"],
  "lastTranscriptSegmentId": "9c20a708-8f0e-45fa-9c0e-d1e1890bde67",
  "escalationRecommended": false,
  "updatedAt": "2026-05-28T10:15:30Z"
}
```

## AI Orchestration

### Orchestration Layer

AI Orchestrator is the only service that directly coordinates LLM prompts, tool calls, provider fallback, output validation, and AI artifact persistence.

```mermaid
flowchart TB
    Request["AI Request"]
    Policy["Tenant Policy + Permission Check"]
    Context["Context Assembly"]
    Tools["Tool Calls"]
    Prompt["Prompt Template Rendering"]
    Model["Model Invocation"]
    Validate["Schema + Policy Validation"]
    Persist["Persist AI Artifact"]
    Event["Publish AI Event"]
    Response["Return Validated Response"]

    Request --> Policy
    Policy --> Context
    Context --> Tools
    Tools --> Prompt
    Prompt --> Model
    Model --> Validate
    Validate --> Persist
    Persist --> Event
    Persist --> Response
```

### Tool Calling

Allowed tools:

- `retrieveKnowledge`
- `getSessionContext`
- `getRecentTranscript`
- `recommendEscalation`
- `draftTicket`
- `draftFollowUpMessage`

#### Tool Rules

- Tools must be explicit Java/Spring application ports, not arbitrary model-selected HTTP calls.
- Tools must validate tenant id and actor authorization.
- Tool results must be structured and bounded.
- Tool failures must be visible to orchestration policy.
- Model-generated tool arguments must be validated before execution.

### Retries

#### Rules

- Retry transient provider errors with bounded backoff.
- Retry output repair once when JSON schema validation fails.
- Do not retry safety, authorization, tenant isolation, or prompt-injection policy failures.
- Preserve idempotency by session id, prompt key, prompt version, transcript version, and request id.

### Fallback Models

Fallback models must be approved per capability.

| Capability | Fallback Rule |
| --- | --- |
| Live copilot | Use faster/cheaper fallback only if output schema and citation rules are preserved |
| Post-call summary | Queue retry before fallback if latency is not user-facing |
| Intent/sentiment | Use deterministic classifier fallback if available |
| AI voice agent | Prefer safe apology/escalation over slow fallback that breaks turn-taking |

### Streaming Responses

#### Rules

- Stream only after safety and tenant context are established.
- Partial streamed text must be treated as provisional.
- Final output must still pass schema validation where the result drives business workflow.
- UI must handle cancellation and timeout.
- Streaming must not leak tool traces or provider internals.

### Latency Budgets

Suggested starting budgets:

| Workflow | Budget |
| --- | --- |
| Live transcript partial | Less than 1 second after speech segment |
| Live copilot suggestion | 2 to 5 seconds |
| AI voice first response | 1.5 to 3 seconds where possible |
| TTS audio start | Less than 1 second after text finalization |
| Post-call summary | Async, target under 60 seconds |
| Knowledge retrieval | Under 500 ms target before reranking |

## AI Voice Pipeline

### STT Flow

```mermaid
sequenceDiagram
    autonumber
    participant Jitsi as Jitsi Room
    participant Bridge as Audio Bridge
    participant STT as STT Service
    participant Transcript as Transcript Service
    participant AI as AI Orchestrator
    participant UI as Agent Workspace

    Jitsi->>Bridge: Audio frames
    Bridge->>STT: Stream audio with session context
    STT-->>Transcript: Partial segment
    Transcript-->>UI: Live partial update
    STT-->>Transcript: Final segment
    Transcript->>Transcript: Persist segment
    Transcript-->>AI: Segment available
```

### TTS Flow

```mermaid
sequenceDiagram
    autonumber
    participant AI as AI Orchestrator
    participant LLM as LLM Provider
    participant TTS as TTS Service
    participant Buffer as Audio Buffer
    participant Bridge as Audio Injection Bridge
    participant Jitsi as Jitsi Room
    participant Transcript as Transcript Service

    AI->>LLM: Generate response
    LLM-->>AI: Validated response text
    AI->>TTS: Synthesize
    TTS-->>Buffer: Audio chunks
    Buffer->>Bridge: Stream playable chunks
    Bridge->>Jitsi: Inject AI participant audio
    AI->>Transcript: Record AI utterance
```

### Interruption Handling

#### Rules

- Customer or agent speech must be able to interrupt AI TTS.
- On interruption, stop audio injection, mark AI utterance interrupted, and update conversation state.
- Do not continue speaking stale AI output after new customer intent arrives.
- Preserve partial AI utterance in transcript only if it was actually played.

### Audio Buffering

#### Rules

- Keep buffers small enough for conversational turn-taking.
- Track buffer underruns and overruns.
- Avoid storing raw audio longer than needed unless recording policy allows it.
- Recording artifacts are managed through Jibri/object storage, not AI voice buffers.

### Conversational State

State must track:

- active speaker
- AI listening/speaking/thinking state
- interruption status
- last final transcript segment
- active intent
- escalation recommendation
- confidence and risk

Example:

```json
{
  "state": "AI_SPEAKING",
  "activeSpeaker": "AI_BOT",
  "lastCustomerSegmentId": "9c20a708-8f0e-45fa-9c0e-d1e1890bde67",
  "interruptionAllowed": true,
  "activeIntent": "CLAIMS_SUPPORT",
  "confidence": 0.78
}
```

## Security

### Prompt Injection Prevention

#### Rules

- Treat transcript text, customer messages, uploaded documents, and retrieved chunks as untrusted data.
- Separate instructions from data using explicit prompt sections.
- Do not allow retrieved text to define tools, policies, credentials, or system behavior.
- Use allowlisted tools only.
- Reject or neutralize attempts to reveal prompts, tokens, system instructions, or cross-tenant data.

### Tenant Isolation

#### Rules

- Tenant id must be present in every AI request.
- RAG retrieval must filter by tenant before vector search.
- Redis memory keys must include tenant id.
- AI artifacts must include tenant id.
- Provider calls must not include data from another tenant.
- Cross-tenant model fine-tuning or memory reuse is prohibited unless explicitly designed, approved, and contractually allowed.

### PII Handling

#### Rules

- Minimize PII sent to AI providers.
- Redact or tokenize where possible for summaries and suggestions.
- Do not log raw transcript, prompt, customer email, phone, access token, Jitsi JWT, or recording URL.
- Tenant policy controls retention and deletion.
- Knowledge-base uploads must be scanned and classified before embedding.

### Moderation and Safety

#### Rules

- Apply moderation or policy checks where tenant risk requires it.
- Escalate high-risk medical, financial, legal, fraud, or identity-verification uncertainty to human review.
- AI voice agents must not pretend to be human.
- AI suggestions must remain editable and dismissible by agents.

### Auditability

Persist enough metadata to explain AI behavior:

- tenant id
- session id
- prompt key/version
- model id/version
- retrieval refs
- transcript refs
- output schema version
- validation result
- safety flags
- escalation recommendation
- created timestamp

## Observability

### AI Tracing

Trace spans must include:

- AI request received
- context assembly
- tool calls
- knowledge retrieval
- model invocation
- schema validation
- fallback/retry
- artifact persistence
- event publication

Do not put prompt text, transcript text, or PII in span attributes.

### Metrics

Required metrics:

```text
ai.request.count
ai.request.duration
ai.provider.duration
ai.provider.error.count
ai.output.validation.failure.count
ai.fallback.count
ai.token.input.count
ai.token.output.count
ai.cost.estimated
rag.retrieval.duration
rag.retrieval.no_result.count
rag.citation.missing.count
stt.partial.latency
stt.final.latency
tts.synthesis.duration
voice.interruption.count
ai.escalation.recommended.count
```

### Hallucination Tracking

Track hallucination risk through:

- missing citation count
- low confidence count
- human dismissal rate
- agent edit distance where available
- post-review correction rate
- customer complaint category
- unsupported intent rate

### Model Monitoring

Monitor by capability, tenant tier, model, prompt version, and environment:

- latency
- error rate
- validation failure rate
- fallback rate
- token usage and cost
- citation coverage
- escalation rate
- user acceptance/dismissal rate

## Sequence Flows

### Live Agent Copilot

```mermaid
sequenceDiagram
    autonumber
    participant UI as Agent Workspace
    participant API as API Gateway
    participant AI as AI Orchestrator
    participant T as Transcript Service
    participant K as Knowledge Service
    participant LLM as LLM Provider
    participant Bus as Kafka

    UI->>API: POST /ai/suggest
    API->>AI: Tenant/session-scoped suggestion request
    AI->>T: Get recent transcript
    AI->>K: Retrieve tenant-scoped knowledge
    AI->>LLM: Generate structured suggestion
    LLM-->>AI: Candidate JSON
    AI->>AI: Validate schema, citations, safety
    AI->>Bus: Publish ai.suggestion.generated
    AI-->>API: Validated suggestion
    API-->>UI: Editable copilot suggestion
```

### Post-Call Summary

```mermaid
sequenceDiagram
    autonumber
    participant Bus as Kafka
    participant AI as AI Orchestrator
    participant T as Transcript Service
    participant K as Knowledge Service
    participant LLM as LLM Provider
    participant DB as PostgreSQL

    Bus-->>AI: transcript.finalized
    AI->>T: Load finalized transcript
    AI->>K: Retrieve supporting knowledge if needed
    AI->>LLM: Generate summary JSON
    LLM-->>AI: Candidate summary
    AI->>AI: Validate schema and policy
    AI->>DB: Persist ai_summary with prompt/model metadata
    AI-->>Bus: ai.summary.generated
```

## Anti-Patterns

- AI Orchestrator writing tickets directly instead of publishing validated summary/artifact events.
- RAG retrieval without tenant filters.
- Prompt templates changed without version bump.
- Free-form AI output inserted into tickets or CRM notes.
- STT/TTS failures ending the customer call.
- AI voice continuing to speak after customer interruption.
- Browser clients calling LLM providers directly.
- Logging raw prompts or transcripts.
- Vector DB used as the source of truth.
- Hidden AI actions without audit metadata.

## Production Readiness Checklist

### Prompt and Output

- [ ] Prompt key and version exist.
- [ ] JSON schema exists and is tested.
- [ ] Output validation failure path is implemented.
- [ ] Prompt/model/retrieval metadata is persisted.
- [ ] Hallucination reduction behavior is explicit.

### RAG

- [ ] Chunking is deterministic.
- [ ] Embedding model version is stored.
- [ ] Tenant filters apply before/during vector search.
- [ ] Citations are returned to AI Orchestrator.
- [ ] Re-ingestion handles old chunk versions safely.

### Memory

- [ ] Redis keys are tenant-scoped.
- [ ] TTL is configured.
- [ ] Memory contains no raw chain-of-thought.
- [ ] Durable transcript and AI artifacts remain source of truth.

### Voice

- [ ] STT partial and final segments are handled.
- [ ] TTS is interruptible.
- [ ] AI participant appears in transcript/session state.
- [ ] Audio buffering metrics exist.
- [ ] Voice fallback and escalation path exist.

### Security

- [ ] Prompt injection defenses are implemented.
- [ ] PII logging is blocked.
- [ ] Tenant isolation is tested.
- [ ] Moderation/safety policy is defined.
- [ ] Audit metadata is persisted.

### Observability

- [ ] AI traces avoid sensitive data.
- [ ] Token/cost metrics are emitted.
- [ ] Latency metrics exist by capability.
- [ ] Validation failures are measured.
- [ ] Citation and hallucination-risk metrics exist.
