# Phase 1: Recording & Transcription Infrastructure - Research

**Research Date:** 2026-06-02

## 1. Spring Boot Multi-Module Setup

### Parent pom.xml Updates
The parent `pom.xml` must register the new modules under `<modules>` to enable aggregated builds:
```xml
<modules>
    <module>services/shared</module>
    <module>services/api-gateway</module>
    <module>services/auth-service</module>
    <module>services/session-service</module>
    <module>services/recording-service</module>
    <module>services/transcript-service</module>
</modules>
```

### Dependency Tree
Each service requires a specialized `pom.xml` inheriting from `engageflow-parent`:
- **recording-service**: Depends on `shared-kernel`, `shared-security`, `shared-observability`, `postgresql` driver, `flyway-core`, Spring Web, Spring Actuator, Spring Data JPA, and AWS S3 SDK (or MinIO client library).
- **transcript-service**: Depends on `shared-kernel`, `shared-security`, `shared-observability`, `postgresql` driver, `flyway-core`, Spring Web, Spring Actuator, Spring Data JPA, Spring WebSocket client.

### Port Allocation & Configuration
- **recording-service**: Runs on port `8083` (Docker mapped as `8083:8083`).
- **transcript-service**: Runs on port `8084` (Docker mapped as `8084:8084`).
- **application.yml parameters**: Ensure standard datasource properties connection pointers matching the Postgres container running on host port `5433` (JDBC `jdbc:postgresql://postgres:5432/engageflow_db`).

---

## 2. Database Migration & Entity Definitions

### Schema Migrations (Flyway)
To prevent runtime JPA mapping errors, schemas must be migration-managed. 

**V202606021200__create_recording_tables.sql (recording-service):**
```sql
CREATE TABLE recordings (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL,
    recording_url TEXT,
    duration INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_recordings_tenant_session 
    ON recordings (tenant_id, session_id);
```

**V202606021201__create_transcript_tables.sql (transcript-service):**
```sql
CREATE TABLE transcript_segments (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    session_id UUID NOT NULL,
    speaker VARCHAR(30) NOT NULL,
    text TEXT NOT NULL,
    start_time DOUBLE PRECISION NOT NULL,
    end_time DOUBLE PRECISION NOT NULL,
    confidence DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_transcript_segments_tenant_session_start 
    ON transcript_segments (tenant_id, session_id, start_time);
```

---

## 3. Media Ingestion & Call Recording (Jibri)

### S3/MinIO Integration Client
- **Adapter Choice:** Use `software.amazon.awssdk:s3` dependency.
- **Client Configuration:** Wire the `S3Client` to connect to endpoint `http://minio:9000` locally, using environment keys `MINIO_ROOT_USER` and `MINIO_ROOT_PASSWORD`.
- **Signed URL Generation:** Use `S3Presigner` to build a presigned HTTP GET request scoped to exactly 15 minutes of validity:
  ```java
  PresignedGetObjectRequest presignedRequest = s3Presigner.presignGetObject(
      GetObjectPresignRequest.builder()
          .signatureDuration(Duration.ofMinutes(15))
          .getObjectRequest(GetOrCreateObjectRequest -> GetOrCreateObjectRequest.bucket("cx-recordings").key(objectKey))
          .build()
  );
  String signedUrl = presignedRequest.url().toString();
  ```

---

## 4. Transcription Streaming & STT APIs

### WebSocket Client Connection to Deepgram
- **Client Setup:** Use Spring's reactive WebSocket client (`StandardWebSocketClient`) to stream raw call audio.
- **Diarization Tags:** Connect using parameters `&diarize=true&punctuate=true&encoding=linear16&sample_rate=16000` to enable multi-speaker separation natively.
- **Ingestion Event Handler:** An incoming webhook on `POST /api/v1/transcripts/events` translates callback bodies into `TranscriptSegment` aggregates and writes them to the database.

---

## 5. Validation Architecture (TDD & Testcontainers)

### Integration Tests (IT) Setup
Unit testing must cover domain aggregate invariants (e.g. status transition constraints inside `EngagementSession`).
Integration tests must spin up lightweight local databases using `@Testcontainers` to verify Flyway DDL executions and repository isolation behavior.

**Base Integration Class:**
```java
@Testcontainers
public abstract class BaseIntegrationTest {
    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
        .withDatabaseName("engageflow_db")
        .withUsername("engageflow")
        .withPassword("engageflow_secure_password");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }
}
```

---

*Research analysis: 2026-06-02*
*Reference during plan checking*
