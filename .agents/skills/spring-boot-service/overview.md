# Skill: spring-boot-service

Use this skill when implementing or modifying a Java 21 / Spring Boot 3 service for EngageFlow.

## Purpose

Teach AI coding agents to create backend service code that follows hexagonal architecture, DDD-lite, tenant isolation, observability, and production-grade Spring Boot conventions.

## Applies To

- Session Service
- Routing Service
- Jitsi Control Service
- Transcript Service
- AI Orchestrator
- Knowledge Service
- Ticket Service
- Notification Service
- Analytics Service
- Compliance Service

## Required Structure

```text
src/main/java/com/cx/{service}/
|-- domain/
|-- application/
|   |-- command/
|   |-- query/
|   |-- port/in/
|   |-- port/out/
|   `-- usecase/
|-- adapter/in/rest/
|-- adapter/in/kafka/
|-- adapter/out/persistence/
|-- adapter/out/kafka/
|-- config/
`-- {Service}Application.java
```

## Testing Guidance

Use no-Spring unit tests for domain/application logic and Spring/Testcontainers integration tests for adapters.

## Observability Guidance

Every use case crossing a service boundary must preserve `tenantId`, `correlationId`, and relevant domain ids in logs, metrics, and traces.

## Security Guidance

Never trust tenant id from request bodies. Resolve tenant from authenticated context, signed customer entry token, or service context.

