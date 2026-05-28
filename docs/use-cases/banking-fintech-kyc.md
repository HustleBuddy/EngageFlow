# Banking & Fintech: Biometric Video KYC & Onboarding

This document defines the architectural blueprint, data models, API schemas, prompt contracts, and verification pipelines for **remote Biometric Video KYC (Know Your Customer) and Customer Onboarding** on the EngageFlow SaaS platform. 

This core verification engine is architected as an abstract, reusable, and tenant-isolated workflow pipeline. While developed with Banking & Fintech as the primary use case, it is structured to allow simple extension to other business domains (such as Insurance claims, Healthcare pre-consultation, and High-value retail) by registering custom validation steps and swapping prompt configurations.

---

## 1. End-to-End System Architecture

Remote Biometric Video KYC enables a customer to verify their identity through a live, recorded video call, combining automated document OCR, biometric facial matching, active compliance consent, and seamless human agent fallback.

### Sequence Flow

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (Web Widget)
    participant Gateway as API Gateway + Auth
    participant Session as Session Service
    participant Jitsi as Jitsi Control Service
    participant AI as AI Orchestrator
    participant Knowledge as Knowledge Service
    participant Compliance as Compliance Service
    participant Agent as Human Agent Workspace

    %% 1. Session Initialization
    Customer->>Gateway: POST /sessions (intent: KYC_ONBOARDING)
    Gateway->>Session: CreateCustomerSessionCommand
    Session->>Session: Create engagement session (mode: AI_FIRST)
    Session-->>Customer: Session ID + Join details
    
    %% 2. Jitsi Video Integration
    Customer->>Gateway: POST /sessions/{id}/join
    Gateway->>Session: Validate join eligibility
    Session->>Jitsi: Generate join credentials
    Jitsi->>Jitsi: Create opaque room & sign role-scoped JWT
    Jitsi-->>Customer: JitsiJoinInfo (Room, JWT)
    
    %% 3. Compliance and Recording Consent
    Customer->>Gateway: POST /sessions/{id}/recording/start
    Gateway->>Session: Start recording request
    Session->>Compliance: Check consent setting & tenant policy
    Compliance-->>Session: Allowed
    Session->>Jitsi: Trigger Jibri recording stream
    Jitsi->>Jitsi: Start Jibri recording to S3
    
    %% 4. Automated Document Verification (OCR)
    Customer->>Gateway: POST /sessions/{id}/kyc/verify-document
    Gateway->>Session: Process ID document image (Base64/S3)
    Session->>AI: Extract document details & check authenticity
    AI->>AI: Run OCR & security validation prompt
    AI-->>Session: OCR Data (Name, DOB, ID Number) + Confidence
    Session->>Compliance: Encrypt and persist OCR fields to kyc_verifications
    
    %% 5. Biometric Facial Matching
    Customer->>Gateway: POST /sessions/{id}/kyc/biometric-match
    Gateway->>Session: Biometric comparison (Live video frame vs ID photo)
    Session->>AI: Match live face descriptor with document portrait
    AI-->>Session: Biometric Match Result (Match: True/False, Score: 0.94)
    
    %% 6. AI Agent Handoff / Human Review
    Session->>Session: Check verification thresholds
    alt Score < Threshold (e.g. low match or bad lighting)
        Session->>Session: Mark KYC status: PENDING_HUMAN_REVIEW
        Session->>Compliance: Log audit event (kyc.review.triggered)
        Session->>Agent: Route session to Agent queue with KYC context
        Agent->>Customer: Join Jitsi room to complete manual verification
    else Verification Successful
        Session->>Session: Mark KYC status: COMPLETED_SUCCESS
        Session->>Compliance: Archive verification package (encrypted)
        Session-->>Customer: 200 OK (Verification Successful)
    end
```

---

## 2. Database Schema Design

Strict tenant isolation requires that all verification tables carry a `tenant_id` column and belong to a unique tenant-scoped database partition or search filter. To support domain extensibility, we utilize a master-detail pattern where a `kyc_verification` comprises multiple generic `kyc_verification_step` rows.

```sql
-- 1. Main KYC Verification Table
CREATE TABLE kyc_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL REFERENCES engagement_sessions(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'INITIATED', -- INITIATED, PROCESSING, PENDING_REVIEW, SUCCESS, FAILED
    risk_level VARCHAR(30) NOT NULL DEFAULT 'LOW',  -- LOW, MEDIUM, HIGH
    attempt_count INT NOT NULL DEFAULT 1,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_kyc_verifications_tenant_session 
    ON kyc_verifications (tenant_id, session_id);
CREATE INDEX idx_kyc_verifications_tenant_status 
    ON kyc_verifications (tenant_id, status);

-- 2. Granular Verification Steps (Extensible Abstraction)
CREATE TABLE kyc_verification_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    verification_id UUID NOT NULL REFERENCES kyc_verifications(id) ON DELETE CASCADE,
    step_type VARCHAR(50) NOT NULL, -- e.g., DOCUMENT_OCR, BIOMETRIC_FACE_MATCH, CONSENT_SIGNATURE, LIVENESS_CHECK
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, COMPLETED_SUCCESS, COMPLETED_FAILED, BYPASSED
    confidence_score NUMERIC(4, 3), -- 0.000 to 1.000
    extracted_data_kms_key UUID, -- KMS Key reference used to encrypt sensitive payload
    encrypted_payload BYTEA, -- Encrypted JSON string of step outcomes (e.g. OCR details, match scores)
    failure_reason VARCHAR(255),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_kyc_step_verification 
    ON kyc_verification_steps (tenant_id, verification_id, step_type);
```

---

## 3. API Specifications

All KYC APIs are tenant-scoped, authenticated, and enforce strict payload and role validations.

### 3.1. Initiate KYC Session
Starts the KYC verification pipeline for a given customer engagement session.

*   **URL**: `/api/v1/sessions/{sessionId}/kyc/initiate`
*   **Method**: `POST`
*   **Headers**:
    *   `Authorization: Bearer <token>`
    *   `X-Tenant-ID: <tenant-uuid>`
*   **Request Body**:
    ```json
    {
      "flowType": "STANDARD_KYC",
      "requiredSteps": ["DOCUMENT_OCR", "BIOMETRIC_FACE_MATCH", "LIVENESS_CHECK"],
      "bypassPolicy": "NEVER"
    }
    ```
*   **Response (201 Created)**:
    ```json
    {
      "verificationId": "a90184b2-019d-4762-b9cf-2b8cf103f19a",
      "sessionId": "6e0a358a-6a45-4e85-a923-3c176b55dd84",
      "status": "INITIATED",
      "createdAt": "2026-05-28T13:20:00Z"
    }
    ```

### 3.2. Verify ID Document (OCR Step)
Accepts a secure reference to an uploaded image of a government-issued ID card or passport, extracts fields, and validates authenticity.

*   **URL**: `/api/v1/sessions/{sessionId}/kyc/verify-document`
*   **Method**: `POST`
*   **Headers**:
    *   `X-Tenant-ID: <tenant-uuid>`
*   **Request Body**:
    ```json
    {
      "documentType": "PASSPORT",
      "imageS3Uri": "s3://cx-kyc-artifacts/tenant-8d09/session-6e0a/passport_front.jpg",
      "country": "IN"
    }
    ```
*   **Response (200 OK)**:
    ```json
    {
      "stepId": "e29cf471-c009-411a-85d1-12f8a9202a0a",
      "status": "COMPLETED_SUCCESS",
      "confidenceScore": 0.985,
      "extractedData": {
        "documentNumber": "********",
        "firstName": "Asha",
        "lastName": "Patil",
        "dateOfBirth": "1994-08-12",
        "expiryDate": "2034-02-15"
      }
    }
    ```

### 3.3. Biometric Facial Matching
Compares a live camera frame (captured securely via the frontend widget) against the photo extracted from the validated government document.

*   **URL**: `/api/v1/sessions/{sessionId}/kyc/biometric-match`
*   **Method**: `POST`
*   **Headers**:
    *   `X-Tenant-ID: <tenant-uuid>`
*   **Request Body**:
    ```json
    {
      "liveFrameS3Uri": "s3://cx-kyc-artifacts/tenant-8d09/session-6e0a/live_face_frame.jpg",
      "documentPhotoS3Uri": "s3://cx-kyc-artifacts/tenant-8d09/session-6e0a/extracted_portrait.jpg"
    }
    ```
*   **Response (200 OK)**:
    ```json
    {
      "stepId": "48bfa0e3-9ab1-4cf1-8c01-f2f2ac33d3ab",
      "status": "COMPLETED_SUCCESS",
      "matchScore": 0.942,
      "isMatch": true
    }
    ```

### 3.4. Fetch Verification Status
Fetches the status of the ongoing KYC verification and its sub-steps.

*   **URL**: `/api/v1/sessions/{sessionId}/kyc/status`
*   **Method**: `GET`
*   **Headers**:
    *   `X-Tenant-ID: <tenant-uuid>`
*   **Response (200 OK)**:
    ```json
    {
      "verificationId": "a90184b2-019d-4762-b9cf-2b8cf103f19a",
      "status": "PENDING_REVIEW",
      "overallRisk": "LOW",
      "steps": [
        {
          "stepType": "DOCUMENT_OCR",
          "status": "COMPLETED_SUCCESS",
          "confidenceScore": 0.985
        },
        {
          "stepType": "BIOMETRIC_FACE_MATCH",
          "status": "COMPLETED_SUCCESS",
          "confidenceScore": 0.942
        },
        {
          "stepType": "LIVENESS_CHECK",
          "status": "FAILED",
          "failureReason": "Liveness analysis score below safety threshold"
        }
      ]
    }
    ```

---

## 4. Prompt Engineering & Verification Contract

The AI Orchestrator processes unstructured documents and live verification steps using strict JSON schema contracts.

### Prompt Template Contract
```text
promptKey: kyc_document_ocr_authenticity
promptVersion: 2026-05-28.1
purpose: Extract text fields and verify the semantic authenticity of a government document.
inputs:
  - documentImageText (OCR raw output text)
  - documentType (PASSPORT, DRIVERS_LICENSE, NATIONAL_ID)
  - expectedCountry (ISO 3166-1 alpha-2)
constraints:
  - Check for mismatch between document format and standard format for the given country.
  - Flag expired documents based on current local time: 2026-05-28.
  - Return "insufficient_evidence" for fields that cannot be read clearly.
output:
  - JSON matching the KycDocumentOcr schema
```

### JSON Schema for Output Validation

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "KycDocumentOcr",
  "type": "object",
  "required": ["documentNumber", "firstName", "lastName", "dateOfBirth", "expiryDate", "isAuthentic", "confidence"],
  "additionalProperties": false,
  "properties": {
    "documentNumber": { "type": "string", "pattern": "^[A-Z0-9-]{6,20}$" },
    "firstName": { "type": "string", "minLength": 1, "maxLength": 100 },
    "lastName": { "type": "string", "minLength": 1, "maxLength": 100 },
    "dateOfBirth": { "type": "string", "format": "date" },
    "expiryDate": { "type": "string", "format": "date" },
    "isAuthentic": { "type": "boolean" },
    "confidence": { "type": "number", "minimum": 0, "maximum": 1 },
    "verificationFlags": {
      "type": "array",
      "items": { "type": "string" }
    },
    "anomaliesDetected": {
      "type": "array",
      "items": { "type": "string" }
    }
  }
}
```

---

## 5. Multi-Domain Extensibility Pattern

To support all industries using a single underlying engine, EngageFlow utilizes a **Domain Config Matrix**. The database schema, session status engine, and event broker are totally domain-agnostic; they simply read the tenant's domain configuration to decide what steps to execute, what prompts to version, and what compliance actions to fire.

```text
+-------------------+      Reads      +-----------------------+      Dynamically Loads
|  Tenant Session   | --------------> | Tenant Domain Config  | ---------------------->  Verification Steps
| (session_service) |                 | (tenant_service/cache)|                          & AI Prompt Templates
+-------------------+                 +-----------------------+                          
                                                  |
                                                  v
                     +---------------------------------------------------------+
                     |                     DOMAIN SCHEMAS                      |
                     +---------------------------------------------------------+
                     | * BANKING & FINTECH (Video KYC)                         |
                     |   - Steps: DOCUMENT_OCR, BIOMETRIC_MATCH, LIVENESS      |
                     |   - Prompt: kyc_document_ocr_authenticity               |
                     |   - Compliance: Biometric Consent, KMS Envelope Encrypt |
                     |                                                         |
                     | * INSURANCE (Claims Verification)                       |
                     |   - Steps: DAMAGE_IMAGE_ANALYSIS, INVOICE_OCR           |
                     |   - Prompt: insurance_damage_estimator                  |
                     |   - Compliance: Fraud Audit Trail, Photo Metadata Check |
                     |                                                         |
                     | * HEALTHCARE (Pre-Consultation Patient Intake)          |
                     |   - Steps: SYMPTOM_ANALYSIS, INSURANCE_CARD_OCR         |
                     |   - Prompt: clinical_symptom_triage                     |
                     |   - Compliance: HIPAA Audit Trail, Immediate Redaction  |
                     |                                                         |
                     | * HIGH-VALUE RETAIL (Consultation Pre-Screening)        |
                     |   - Steps: LEAD_QUALIFICATION, REWARD_PROGRAM_MATCH     |
                     |   - Prompt: ecommerce_lead_grader                       |
                     |   - Compliance: Standard Opt-In, CRM Sync Hook          |
                     +---------------------------------------------------------+
```

### Implementing Domain Swapping
1.  **Register a New Step Type**: Developers register custom steps (e.g., `DAMAGE_IMAGE_ANALYSIS` for Insurance) in the `kyc_verification_steps.step_type` database column enum.
2.  **Define Domain-Specific Prompts**: Register unique prompt templates under specialized system keys (e.g., `insurance_damage_estimator`) in the AI Orchestrator database.
3.  **Assign the Domain in Tenant Config**: When the Session Service initiates a new customer call, it queries the Tenant Config cache. If the tenant's vertical is `INSURANCE`, it automatically initiates the session with `DAMAGE_IMAGE_ANALYSIS` steps, bypassing standard KYC document steps entirely.
