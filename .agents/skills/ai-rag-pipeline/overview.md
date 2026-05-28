# Skill: ai-rag-pipeline

Use this skill for AI Orchestrator, Knowledge Service, embeddings, retrieval, citations, and schema-validated AI output.

## Purpose

Implement RAG and AI workflows that are tenant-scoped, cited, observable, and resistant to hallucination.

## Testing Guidance

Use deterministic fixtures. Do not require live LLM or embedding provider calls in normal CI.

## Observability Guidance

Track retrieval latency, no-result count, citation coverage, model latency, validation failures, token usage, and fallback rate.

## Security Guidance

Treat transcripts, documents, and retrieved chunks as untrusted data.

