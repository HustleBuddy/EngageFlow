# EngageFlow CX Platform - Local Development Setup Guide

This guide provides a comprehensive walkthrough, architecture blueprint, service communication flow, and troubleshooting directory for running and debugging the EngageFlow customer engagement platform in your local workspace.

---

## 1. Local Development Topology

To optimize memory usage, build speed, and debugging convenience, the local setup supports two distinct operational topology modes:

### A. Infrastructure-Only Mode (`make infra`) - Recommended Default
Only third-party platform stores, databases, brokers, and telemetry aggregators run inside Docker containers. The Spring Boot 3 Java microservices and React dashboards run directly on your host machine.
- **Pros**: Dynamic hot-reloading in milliseconds, active line-by-line IDE debugging/breakpoints, trace correlation, and reduced memory profile.

### B. Full-Containerized Mode (`make up`)
Every platform service, including your custom API Gateway, Authentication Service, Session Service, and React frontend portals, is built and orchestrated inside private containers on a shared virtual bridge network.
- **Pros**: Complete production network parity, zero local runtime dependency requirements, and isolated system testing.

```mermaid
graph TD
    %% Clients & Gateways
    Client[Developer Browser]
    Gateway[API Gateway :8080]
    
    %% Microservices
    Auth[Auth Service :8081]
    Session[Session Service :8082]
    
    %% Databases
    Postgres[(PostgreSQL :5432)]
    Redis[(Redis Cache :6379)]
    Kafka[(Apache Kafka :29092)]
    Minio[(MinIO Storage :9000)]
    
    %% Observability
    Grafana[Grafana :3000]
    Prometheus[Prometheus :9090]
    Loki[Loki :3100]
    Tempo[Tempo :3200]

    %% Routing
    Client -->|API calls| Gateway
    Gateway -->|Forward /api/v1/auth| Auth
    Gateway -->|Forward /api/v1/sessions| Session
    
    %% Service Dependencies
    Auth --> Postgres
    Auth --> Redis
    Session --> Postgres
    Session --> Redis
    Session --> Kafka
    
    %% Observability Scrapes & Shipments
    Gateway -.->|OTLP Traces| Tempo
    Auth -.->|OTLP Traces| Tempo
    Session -.->|OTLP Traces| Tempo
    
    Prometheus -.->|Scrapes Actuator Metrics| Gateway
    Prometheus -.->|Scrapes Actuator Metrics| Auth
    Prometheus -.->|Scrapes Actuator Metrics| Session
    
    Grafana --> Prometheus
    Grafana --> Loki
    Grafana --> Tempo
```

---

## 2. Service Communication Flow

Data routing and operations inside the environment behave as follows:

### A. Synchronous HTTP Dispatches
1. A client frontend (e.g. `customer-widget` on port `3001` or `agent-dashboard` on port `3002`) sends an HTTP request.
2. The request hits the [API Gateway](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/services/api-gateway) on port `8080`.
3. The Gateway resolves the contextual `tenant_id`, checks rate limits in [Redis](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/docker-compose.yml#L31-L47), and forwards the request:
   - `/api/v1/auth/**` -> [Auth Service](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/services/auth-service) (`http://auth-service:8081`)
   - `/api/v1/sessions/**` -> [Session Service](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/services/session-service) (`http://session-service:8082`)

### B. Asynchronous Event Pipeline
1. When session statuses evolve, the [Session Service](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/services/session-service) writes updates transactionally to PostgreSQL and publishes a fact event (e.g. `engagement.session.created`) to the [Apache Kafka](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/docker-compose.yml#L66-L91) broker.
2. Other microservices consume the fact events asynchronously from Kafka topics to perform analytical, transcription, or AI operations.

### C. Observability Integration (The LGTM Stack)
- **Metrics**: Spring Boot Actuators emit Prom metrics. [Prometheus](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/infra/prometheus/prometheus.yml) scrapes `/actuator/prometheus` endpoints on services every 10 seconds.
- **Traces**: Services push OpenTelemetry spans to [Tempo](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/docker-compose.yml#L164-L177) via OTLP (port `4317`).
- **Logs**: Applications stream output to Loki, which aggregates them under specific tenant-label formats.
- **Visualizations**: Developers browse all telemetry in [Grafana](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/infra/grafana/datasources.yaml) (`http://localhost:3000`) for seamless system-wide distributed debugging.

---

## 3. Developer Onboarding Manual

The workspace has been completely parameterized and integrated into a unified onboarding sequence:

### Phase 1: Bootstrap Workspace
Run the bootstrapper to check your tools, copy environments, and generate Java target executable jars:
```bash
# Executed from the workspace root:
make bootstrap
```
*(This automatically runs [bootstrap.ps1](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/scripts/bootstrap.ps1) on Windows or [bootstrap.sh](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/scripts/bootstrap.sh) on Unix.)*

### Phase 2: Launch Stack
Depending on your work model, launch the desired container topology:
```bash
# To run infrastructure-only (databases + observability only - highly recommended):
make infra

# To run the entire monolithic multi-container stack:
make up
```

### Phase 3: Inspect Port Mapping
Run `make info` to inspect active port configurations, visualizer dashboards, and S3 credentials:
```bash
make info
```

---

## 4. Port Mapping & Access Reference

| Service | Container Name | Host Port | Default Credentials | Description |
| --- | --- | --- | --- | --- |
| **API Gateway** | `engageflow-api-gateway` | `8080` | *None* | Central API Gateway routing reverse-proxy |
| **Auth Service** | `engageflow-auth-service` | `8081` | *None* | Keycloak-less tenant auth & role validator |
| **Session Service** | `engageflow-session-service` | `8082` | *None* | Manages calls, Jitsi rooms, and lifecycle |
| **Customer Widget** | `engageflow-customer-widget` | `3001` | *None* | Client call-initiating widget interface |
| **Agent Dashboard** | `engageflow-agent-dashboard` | `3002` | *None* | Agent queue, call, and AI workspace portal |
| **PostgreSQL** | `engageflow-postgres` | `5432` | `engageflow` / `engageflow_secure_password` | DB server storing customer & tenant transaction data |
| **Redis** | `engageflow-redis` | `6379` | *None* | High-performance cache & session presence storage |
| **Kafka Broker** | `engageflow-kafka` | `29092` | *None* | Transactional event broker for decoupled messaging |
| **MinIO API** | `engageflow-minio` | `9000` | `engageflow_admin` / `engageflow_secure_secret` | S3 API endpoint for call recordings & assets |
| **MinIO Console** | `engageflow-minio` | `9001` | `engageflow_admin` / `engageflow_secure_secret` | Browser interface for MinIO administrative management |
| **Grafana** | `engageflow-grafana` | `3000` | `admin` / `admin` | Telemetry visualizer mapped with metrics/trace sources |
| **Prometheus** | `engageflow-prometheus` | `9090` | *None* | Metrics polling aggregator engine |
| **Loki** | `engageflow-loki` | `3100` | *None* | Log database indexing application logs |
| **Tempo** | `engageflow-tempo` | `3200` | *None* | Tracing analyzer ingest endpoint |

---

## 5. Troubleshooting Diagnostics Guide

### Problem: Spring Boot container fails immediately with database/connection errors on startup
- **Cause**: Microservice containers booted before the PostgreSQL database or Kafka broker was fully initialized.
- **Solution**: We implemented robust container-level healthchecks. All core Spring services in [docker-compose.yml](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/docker-compose.yml) now utilize `depends_on` with `condition: service_healthy`. If starting manually, make sure PostgreSQL and Redis are ready first, or run `make restart`.

### Problem: Container build fails with "target/*.jar: no matching files found"
- **Cause**: The microservice Maven build has not run on the host, meaning there are no JAR files in the target directories to copy into the Docker image.
- **Solution**: Run `make bootstrap` or `make build-backend` on the host to generate the required executable `.jar` artifacts before invoking Docker Compose.

### Problem: Port Conflict on `5432` or `6379`
- **Cause**: A local instance of PostgreSQL or Redis is already running natively on your host machine.
- **Solution**: Stop your native system services or update the host port mapping in [docker-compose.yml](file:///c:/Users/sagar/OneDrive/Documents/CX%20platform/docker-compose.yml) (e.g., change `"5432:5432"` to `"5433:5432"`).

### Problem: MinIO buckets are missing or S3 operations return "BucketNotFound"
- **Cause**: The MinIO storage engine was wiped but the buckets were not recreated.
- **Solution**: We created an automated `minio-init` container in our Docker Compose configuration. On startup, it automatically provisions the `cx-recordings`, `cx-transcripts`, and `cx-knowledge` S3 buckets. If needed, force initialization by running `make restart`.

### Problem: Grafana cannot find Tempo traces
- **Cause**: OpenTelemetry export endpoints are incorrectly configured on the host.
- **Solution**: Ensure your local service environment has `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317` set when running on the host, or `http://tempo:4317` when running inside Docker.
