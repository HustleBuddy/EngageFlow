# Patterns: ai-rag-pipeline

## RAG Flow

```text
upload -> validate -> store source -> extract -> chunk -> embed -> persist metadata -> vector upsert -> retrieve with tenant filters -> cite -> prompt -> validate JSON
```

## Output Validation

```json
{
  "suggestedResponse": "string",
  "confidence": 0.84,
  "risk": "LOW",
  "requiresHumanReview": true,
  "evidence": []
}
```

## Prompt Metadata

Persist prompt key/version, model id, transcript refs, retrieval refs, validation status, tenant id, and session id.

