# Observability: fintech-kyc-verification

Strict auditing and performance monitoring are mandated for verification workflows.

## 1. Structured Logging Schema
All logs emitted by the KYC verification system must use structured JSON format, including `tenantId`, `sessionId`, `verificationId`, and `correlationId`.

```json
{
  "timestamp": "2026-05-28T13:30:15.102Z",
  "level": "INFO",
  "logger": "com.cx.kyc.DocumentVerifier",
  "message": "Document OCR validation complete",
  "tenantId": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538",
  "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
  "verificationId": "a90184b2-019d-4762-b9cf-2b8cf103f19a",
  "correlationId": "2b781a70-6726-4a65-a003-22ad4b89bdb7",
  "payload": {
    "stepType": "DOCUMENT_OCR",
    "status": "COMPLETED_SUCCESS",
    "ocrConfidence": 0.985,
    "isAuthentic": true
  }
}
```

## 2. Custom KYC Metrics
Services must publish the following metrics to Prometheus/Micrometer:

| Metric Name | Type | Labels | Description |
| --- | --- | --- | --- |
| `kyc.verification.initiated.count` | Counter | `tenant_id`, `flow_type` | Total verification sessions started |
| `kyc.verification.completed.count` | Counter | `tenant_id`, `status` | Total verifications ended (SUCCESS/FAILED) |
| `kyc.step.duration.seconds` | Timer | `tenant_id`, `step_type`, `status` | Time taken to process OCR, matching, etc. |
| `kyc.biometric.confidence.score` | Gauge | `tenant_id` | Match score distribution of face matches |
| `kyc.review.escalated.count` | Counter | `tenant_id`, `reason` | Automated-to-human review triggers |

## 3. Alerts
Alerts must be triggered if:
- OCR or biometric service failure rate exceeds 5% in a 5-minute window (`ai.provider.error.count`).
- A tenant experiences high-frequency KYC failures (>15 failures in 10 minutes), representing potential coordinated fraud.
