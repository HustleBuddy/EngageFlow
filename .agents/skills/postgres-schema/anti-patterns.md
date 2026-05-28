# Anti-Patterns: postgres-schema

- Tenant tables without `tenant_id`.
- Query by id only.
- JSON blob for core lifecycle data.
- Manual production schema changes.
- Destructive migration in one step.
- Missing index for tenant-scoped list endpoint.

