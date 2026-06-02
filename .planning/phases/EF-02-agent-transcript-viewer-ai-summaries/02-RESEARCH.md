# Phase 2: Agent Transcript Viewer & AI Summaries - Research

**Research Date:** 2026-06-02

## 1. Frontend Transcript Viewer Features (React/TypeScript)

### Keyword Search
The React Transcript Panel must support case-insensitive text search. Filtering can be done in-memory on the `activeTranscript` lines:
```typescript
const filteredTranscript = activeTranscript.filter(line => 
  line.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
  line.speaker.toLowerCase().includes(searchQuery.toLowerCase())
);
```
Keyword matches in the UI should be highlighted using modern CSS styling (e.g. `bg-yellow-500/30 text-yellow-100 rounded px-0.5`).

### Transcript Download Utility
Finalized transcripts should be downloadable as plain text (`TXT`) or structured `JSON`.
- **TXT Format:** Format lines chronologically as `[Timestamp] SPEAKER: Text`.
- **JSON Format:** Export raw transcript entities.
Using browser Blob APIs is highly efficient:
```typescript
const exportTranscriptAsTxt = (lines: TranscriptLine[]) => {
  const content = lines.map(l => `[${l.timestamp}] ${l.speaker}: ${l.text}`).join('\n');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `transcript-${activeSessionId}.txt`;
  link.click();
  URL.revokeObjectURL(url);
};
```

---

## 2. AI Summary Service Setup (`ai-summary-service`)

### Parent pom.xml Updates
The parent `pom.xml` must register the new module under `<modules>`:
```xml
<modules>
    ...
    <module>services/ai-summary-service</module>
</modules>
```

### Dependency Architecture
The `ai-summary-service` module will inherit from `engageflow-parent` and depend on:
- `shared-kernel`, `shared-security`, `shared-observability`
- Spring Web, JPA, Flyway, PostgreSQL, Actuator
- Spring AI Starter (e.g. `org.springframework.ai:spring-ai-openai-spring-boot-starter:0.8.1` or direct LLM REST clients)

### Port Allocation & Configuration
- **Port:** Runs on port `8085` (Docker mapped as `8085:8085`).
- **Gateway Mapping:** Route `/api/v1/sessions/*/summary*` to port 8085.

---

## 3. Database Migration & Entity Definitions

To prevent runtime errors, AI summaries must be migration-managed under table name `ai_summaries`.

**V202606021202__create_summary_tables.sql (ai-summary-service):**
```sql
CREATE TABLE ai_summaries (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL UNIQUE,
    summary TEXT NOT NULL,
    customer_issue TEXT NOT NULL,
    sentiment VARCHAR(30) NOT NULL,
    action_items TEXT NOT NULL, -- Stored as semi-structured JSON string or flat text
    follow_up_required BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_ai_summaries_tenant_session 
    ON ai_summaries (tenant_id, session_id);
```

---

## 4. Structured LLM JSON Schema Parsing

The post-call analysis must parse text transcripts into structured JSON summaries conforming to a strict schema:
```json
{
  "summary": "Short narrative of call topic",
  "customerIssue": "Primary reason for calling",
  "sentiment": "POSITIVE | NEUTRAL | NEGATIVE",
  "actionItems": ["List of next steps"],
  "followUpRequired": true
}
```

Using Spring AI's `BeanOutputParser` or direct schema-aligned LLM prompts enables robust validation:
```java
String promptTemplate = """
    Analyze the following customer service call transcript and extract a structured summary.
    Transcript:
    {transcript}
    
    Format your response STRICTLY as a JSON object matching this schema:
    {format_instructions}
    """;
```

For local sandbox developer setups where external OpenAI/Anthropic APIs are offline, a fallback mock model generating structured JSON based on call keywords will ensure continuous offline testing capability.

---

*Research analysis: 2026-06-02*
*Reference during Phase 2 plan checking*
