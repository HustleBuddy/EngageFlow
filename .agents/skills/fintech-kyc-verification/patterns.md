# Patterns: fintech-kyc-verification

## 1. Domain Event Outbox Pattern
Every verification state transition must write an event to the outbox inside the same database transaction.

```java
@Transactional
public KycVerificationResult verifyDocument(VerifyDocumentCommand command) {
    tenantGuard.requireTenant(command.tenantId());
    
    // 1. Load active verification record
    KycVerification verification = repository.findBySessionIdAndTenantId(command.sessionId(), command.tenantId())
        .orElseThrow(() -> new ResourceNotFoundException("Verification not found"));
    
    // 2. Perform OCR and extract fields using AI Orchestrator Client
    OcrExtractionResult ocr = aiOrchestratorClient.extractDocument(command.imageS3Uri(), command.documentType());
    
    // 3. Encrypt sensitive fields using KMS Envelope Encryptor
    EncryptedPayload encryptedOcr = envelopeEncryptor.encrypt(ocr.toSensitiveJson(), command.tenantId());
    
    // 4. Record step results
    KycVerificationStep step = verification.addStep(
        VerificationStepType.DOCUMENT_OCR,
        ocr.isAuthentic() ? StepStatus.COMPLETED_SUCCESS : StepStatus.COMPLETED_FAILED,
        ocr.confidenceScore(),
        encryptedOcr
    );
    
    repository.save(verification);
    
    // 5. Emit Outbox Event (Must happen within database transaction)
    outboxEventRepository.save(new OutboxEvent(
        UUID.randomUUID(),
        "kyc.step.completed",
        command.tenantId(),
        new KycStepCompletedPayload(verification.getId(), step.getType(), step.getStatus()),
        command.correlationId()
    ));
    
    return KycVerificationResult.from(verification, step);
}
```

## 2. Vector DB Retrieval Filter Pattern
Knowledge bases queried by the AI KYC Assistant must strictly isolate retrieval by tenant ID at search execution time.

```json
{
  "vectorFilter": {
    "and": [
      { "field": "tenantId", "operator": "EQUALS", "value": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538" },
      { "field": "status", "operator": "EQUALS", "value": "ACTIVE" },
      { "field": "visibility", "operator": "IN", "value": ["AGENT_COPILOT", "AI_BOT"] }
    ]
  }
}
```
