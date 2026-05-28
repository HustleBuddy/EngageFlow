# ==============================================================================
# EngageFlow CX Platform - Developer Orchestration Engine (Makefile)
# ==============================================================================
# Cross-platform command shell utility
ifeq ($(OS),Windows_NT)
    SHELL_BOOTSTRAP = powershell -ExecutionPolicy Bypass -File ./scripts/bootstrap.ps1
    DETECTED_OS = Windows
else
    SHELL_BOOTSTRAP = chmod +x ./scripts/bootstrap.sh && ./scripts/bootstrap.sh
    DETECTED_OS = Unix
endif

.PHONY: help bootstrap up down infra restart status logs clean info \
        build-backend test-backend build-frontend web-install \
        web-dev-widget web-dev-dashboard run-gateway run-auth run-session

# ------------------------------------------------------------------------------
# 1. HELP & INFO TARGETS
# ------------------------------------------------------------------------------
help:
	@echo "======================================================================"
	@echo "    EngageFlow CX Platform local Development Environment Manager    "
	@echo "======================================================================"
	@echo "Detected OS: $(DETECTED_OS)"
	@echo ""
	@echo "--- 1. Workspace Lifecycle & Provisioning ---"
	@echo "  make bootstrap         - Automated validation, .env setup, and workspace compilation"
	@echo "  make up                - Launch FULL stack container cluster in background"
	@echo "  make infra             - Launch infrastructure cluster only (DB, Redis, Kafka, LGTM)"
	@echo "                           (Recommended for fast IDE microservice debugging)"
	@echo "  make down              - Shutdown all running stack containers"
	@echo "  make restart           - Restart all active stack containers"
	@echo "  make clean             - Complete teardown and wipe of all databases & persistent volumes"
	@echo ""
	@echo "--- 2. Diagnostic & Shell Commands ---"
	@echo "  make status            - Output real-time container status and healthcheck telemetry"
	@echo "  make logs              - Follow trace logs across all active containers"
	@echo "  make info              - Display beautifully formatted routing ports and admin credentials"
	@echo "  make shell-db          - Access live PostgreSQL command-line terminal (psql)"
	@echo "  make shell-redis       - Access live Redis CLI interactive console"
	@echo ""
	@echo "--- 3. Host Java Microservices (Spring Boot 3 + Java 21) ---"
	@echo "  make build-backend     - Compile and generate all microservices jar distributions"
	@echo "  make test-backend      - Run unified unit/integration tests across Maven modules"
	@echo "  make run-gateway       - Boot Spring Cloud Gateway locally on port 8080"
	@echo "  make run-auth          - Boot Authentication Service locally on port 8081"
	@echo "  make run-session       - Boot Session Management Service locally on port 8082"
	@echo ""
	@echo "--- 4. Host Web Portals (React + TS workspaces) ---"
	@echo "  make web-install       - Install dependencies for all apps and library packages"
	@echo "  make web-dev-widget    - Spin up Customer Call widget in dev mode (localhost:3001)"
	@echo "  make web-dev-dashboard - Spin up Agent Control dashboard in dev mode (localhost:3002)"
	@echo "======================================================================"

# ------------------------------------------------------------------------------
# 2. RUNTIME & INFRASTRUCTURE TARGETS (DOCKER)
# ------------------------------------------------------------------------------
bootstrap:
	@echo "Bootstrapping workspace environment..."
	@$(SHELL_BOOTSTRAP)

up:
	docker-compose up -d

infra:
	docker-compose up -d postgres redis zookeeper kafka minio minio-init prometheus loki tempo grafana
	@echo ""
	@echo "======================================================================"
	@echo "Infrastructure components are booting up!"
	@echo "You can now run Java microservices in your IDE or locally."
	@echo "Check access credentials using 'make info'"
	@echo "======================================================================"

down:
	docker-compose down

restart:
	docker-compose restart

status:
	docker-compose ps

logs:
	docker-compose logs -f

clean:
	docker-compose down -v

shell-db:
	docker-compose exec postgres psql -U engageflow -d engageflow_db

shell-redis:
	docker-compose exec redis redis-cli

info:
	@echo "======================================================================"
	@echo "                  ENGAGEFLOW ROUTING & ACCESS MAP                    "
	@echo "======================================================================"
	@echo "--- CORE API GATEWAY ROUTER ---"
	@echo "  - Local API Entrypoint       : http://localhost:8080"
	@echo "  - API Actuator Health Checks : http://localhost:8080/actuator/health"
	@echo ""
	@echo "--- COMPONENT MICROSERVICES (LOCAL DIRECT PORTS) ---"
	@echo "  - Auth Service Entrypoint    : http://localhost:8081 (Actuator: /actuator/prometheus)"
	@echo "  - Session Service Entrypoint : http://localhost:8082 (Actuator: /actuator/prometheus)"
	@echo ""
	@echo "--- WEB APPLICATIONS ---"
	@echo "  - Customer Calling Widget    : http://localhost:3001"
	@echo "  - Agent Control Dashboard    : http://localhost:3002"
	@echo ""
	@echo "--- S3 OBJECT STORAGE (MINIO) ---"
	@echo "  - Storage API Endpoint       : http://localhost:9000"
	@echo "  - Admin Web Dashboard Panel  : http://localhost:9001"
	@echo "  - Admin Access User          : engageflow_admin"
	@echo "  - Admin Access Password      : engageflow_secure_secret"
	@echo ""
	@echo "--- OBSERVABILITY & TELEMETRY SYSTEMS ---"
	@echo "  - Grafana Unified Dashboard  : http://localhost:3000 (admin / admin)"
	@echo "  - Prometheus (Metrics DB)    : http://localhost:9090"
	@echo "  - Loki (Logs Engine)         : http://localhost:3100"
	@echo "  - Tempo (Distributed Tracing): http://localhost:3200 (OTLP gRPC receiver: 4317)"
	@echo "======================================================================"

# ------------------------------------------------------------------------------
# 3. BACKEND JAVA SERVICES (MAVEN)
# ------------------------------------------------------------------------------
build-backend:
	mvn clean package -DskipTests

test-backend:
	mvn clean test

run-gateway:
	mvn -pl services/api-gateway spring-boot:run

run-auth:
	mvn -pl services/auth-service spring-boot:run

run-session:
	mvn -pl services/session-service spring-boot:run

# ------------------------------------------------------------------------------
# 4. FRONTEND APPLICATIONS (NODE.JS)
# ------------------------------------------------------------------------------
web-install:
	cd web && npm install

web-dev-widget:
	cd web && npm run dev -w customer-widget

web-dev-dashboard:
	cd web && npm run dev -w agent-dashboard
