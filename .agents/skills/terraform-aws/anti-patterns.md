# Anti-Patterns: terraform-aws

- Manual cloud console changes.
- Public databases, Redis, Kafka, or Jitsi admin interfaces.
- Secrets in Terraform variables or outputs.
- One IAM role with broad permissions for all services.
- No lifecycle policy for recordings.
- Mutable production infrastructure outside review.

