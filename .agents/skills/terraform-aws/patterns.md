# Patterns: terraform-aws

## Module Structure

```text
infra/terraform/
|-- environments/
|   |-- dev/
|   |-- staging/
|   `-- prod/
|-- modules/
|   |-- service/
|   |-- s3-recordings/
|   |-- kafka/
|   |-- postgres/
|   `-- observability/
```

## S3 Path Convention

```text
s3://cx-platform-{env}/tenant/{tenantId}/session/{sessionId}/recording/{recordingId}.mp4
```

