# Testing Strategy: fintech-kyc-verification

Any modifications to the KYC system must be covered by thorough tests near the domain and application boundaries.

## 1. Tenant-Isolation Verification Tests
Tests must explicitly validate that records from Tenant A are completely isolated and inaccessible during execution context of Tenant B.

```java
@SpringBootTest
class KycIsolationTest {

    @Autowired
    private KycVerificationService kycService;

    @Test
    void testTenantDataLeakPrevention() {
        UUID tenantA = UUID.randomUUID();
        UUID tenantB = UUID.randomUUID();
        UUID sessionA = UUID.randomUUID();

        // 1. Create a session for Tenant A
        kycService.initiateKyc(new InitiateKycCommand(tenantA, sessionA));

        // 2. Attempt to fetch details using Tenant B context - Must fail or return empty
        assertThrows(SecurityException.class, () -> {
            kycService.getKycStatus(new GetKycStatusCommand(tenantB, sessionA));
        });
    }
}
```

## 2. Biometric and OCR Adapter Mocks
- Mock external AI services (like OCR readers and facial-matching libraries) using localized, deterministic profiles.
- Write contract tests mapping mocked outputs directly against the structural `KycDocumentOcr` JSON validation schema.

## 3. Integration & Outbox Tests
- Verify that a completed KYC step reliably populates the `OutboxEvent` repository in the same PostgreSQL transaction.
- Check that Kafka message consumers are idempotent when processing retried `kyc.*` events.
