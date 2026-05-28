# Skill: auth-jwt

Use this skill for JWT/OAuth2 authentication, RBAC, signed customer entry tokens, and service authorization.

## Purpose

Implement secure identity and authorization controls for multi-tenant EngageFlow workflows.

## Testing Guidance

Test valid, expired, wrong audience, wrong issuer, missing role, wrong tenant, and cross-tenant access.

## Observability Guidance

Track auth failures by safe reason category without logging tokens.

## Security Guidance

Never trust unsigned claims or tenant ids from request bodies.

