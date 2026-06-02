# Technology Stack

**Analysis Date:** 2026-06-02

## Languages

**Primary:**
- **Java 21** - Backend core services (`api-gateway`, `auth-service`, `session-service`, `shared`)
- **TypeScript 5.2.2** - Frontend applications and shared packages (`customer-widget`, `agent-dashboard`, and custom packages like `jitsi-adapter`, `api-client`, `realtime-client`, `auth`, `design-system`, `telemetry`)

**Secondary:**
- **JavaScript (ES Module / CommonJS)** - Frontend build and configuration tooling (Vite, Tailwind, ESLint configs)
- **SQL** - Database migrations (Flyway)

## Runtime

**Environment:**
- **Java Runtime Environment (JRE) 21** - Core execution environment for Spring Boot backend microservices
- **Node.js 20.x / 18.x** - Execution environment for frontend development, compilation, and building
- **Browser Runtime** - Modern HTML5, ES6+ browser runtime for customer and agent apps

**Package Managers:**
- **Maven 3.x** - Backend dependency management, multi-module build aggregator, and compilation lifecycle (`pom.xml` at root, services, and sub-modules)
- **npm 10.x** - Frontend package manager utilizing npm workspaces (`package.json` at web root with workspaces configured for `apps/*` and `packages/*`)
- Lockfiles: `package-lock.json` at `web/` and at the root level

## Frameworks

**Core:**
- **Spring Boot 3.2.5** - Core backend framework (REST APIs, security, autoconfiguration, JPA integration)
- **Spring Cloud 2023.0.1** - Cloud gateway, service integration, and environment management (Spring Cloud Gateway in `api-gateway`)
- **React 18.2.0** - Frontend UI library for customer widget and agent workspace
- **Zustand 4.5.0** - Lightweight client-side store for UI state management in both dashboard and widget
- **TanStack React Query 5.51.0** - Asynchronous server-state synchronization and cache management in React frontends
- **Tailwind CSS 3.4.0** - Frontend styling framework with utility classes, supporting design tokens and branding

**Testing:**
- **JUnit 5 & AssertJ** - Core backend unit and integration testing frameworks
- **Testcontainers** - Spin up lightweight Docker containers (PostgreSQL, Redis, Kafka) for backend integration tests (`@Testcontainers`)
- **Vitest 1.6.0** - Blazing fast frontend unit/component test runner designed for Vite projects
- **React Testing Library 15.0.0** - User-behavior focused frontend component testing
- **JSDOM 24.0.0** - Pure-JavaScript implementation of standard web technologies for frontend headless testing

**Build/Dev:**
- **Vite 5.x** - Next-generation frontend bundler and dev server
- **Lombok 1.18.36** - Boilerplate reduction annotations for Java classes (getters, setters, builders)
- **MapStruct 1.5.5.Final** - Compile-time safe Java bean mapper (separates domain and DB entity layers)
- **TypeScript compiler (tsc)** - Compiler and typechecker for frontend TypeScript compilation

## Key Dependencies

**Critical:**
- **Spring Boot Starter Data JPA / Hibernate** - Database ORM mapping and repository abstractions
- **PostgreSQL JDBC Driver 42.7.3** - Database client driver for PostgreSQL connection
- **Flyway Database Migrations 9.22.3** - Schema versioning and automated migrations tool
- **Springdoc OpenAPI 2.5.0** - Automated generation of OpenAPI 3 specifications (`springdoc-openapi-starter-webmvc-ui`)
- **OpenTelemetry API (OTel) 1.31.0** - Distributed tracing and metric gathering integrations
- **Lucide React 0.395.0** - High-quality clean SVG icon library for frontend dashboard and widget
- **Jitsi Meet External API** - IFrame API script tag integration for embedding voice/video calls inside frontends

**Infrastructure:**
- **Spring Boot Starter Actuator** - Production-ready endpoints (health, info, metrics)
- **Spring Boot Starter Web / WebFlux** - Multi-threaded MVC and reactive web server support (Gateway uses WebFlux/Netty; other services use WebMVC/Tomcat)
- **Spring Kafka** - Spring wrapper around Kafka clients for publishing and consuming events
- **Spring Data Redis** - Cache abstraction and Redis connection management (Lettuce driver)

## Configuration

**Environment:**
- **Environment variables (`.env`)** - Externalized key-value pairs (e.g. database credentials, Kafka hosts, secrets) loaded at runtime by Docker Compose or Kubernetes
- **`application.yml`** - Service-specific Spring configuration profiles and default properties
- **Vite Environment Variables** - Scoped using `import.meta.env` with prefix `VITE_` in frontend apps

**Build:**
- `pom.xml` - Parent-aggregator Maven configuration defining global dependency constraints and plugin rules
- `web/package.json` - Frontend monorepo workspaces and shared script registry
- `tsconfig.json` - Compiler definitions for TypeScript checking
- `vite.config.ts` - Bundler settings, routing plugins, and dev server configurations
- `tailwind.config.js` & `postcss.config.js` - Styling themes, typography, colors, and utility filters

## Platform Requirements

**Development:**
- **Operating System** - Windows, macOS, or Linux supporting Java 21, Node.js 20, and Docker
- **Docker & Docker Compose 3.8+** - Mandatory for local environment datastores (PostgreSQL, Redis, Kafka, MinIO) and observability stacks (Loki, Tempo, Prometheus, Grafana)
- **IDE** - IntelliJ IDEA, VS Code, or Cursor with Lombok/TypeScript plugin support

**Production:**
- **Containerization** - Multi-stage lightweight Docker images compiled as non-root users
- **Orchestration** - Kubernetes (EKS, GKE, self-hosted) with Helm Charts
- **Cloud Infrastructure** - AWS or equivalent (RDS PostgreSQL, ElastiCache Redis, MSK Kafka, S3 Object Storage)

---

*Stack analysis: 2026-06-02*
*Update after major dependency changes*
