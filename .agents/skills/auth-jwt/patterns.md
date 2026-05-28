# Patterns: auth-jwt

## Roles

```text
CUSTOMER_PARTICIPANT
AGENT
SUPERVISOR
ADMIN
SERVICE
```

## Authorization Rule

```text
allow if authenticated tenant matches resource tenant
and role has action permission
and actor has resource relationship
```

## Jitsi JWT Rule

Only Jitsi Control Service signs short-lived room-scoped participant tokens.

