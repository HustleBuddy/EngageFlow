# EngageFlow Development Makefile

.PHONY: help up down restart logs status shell-db shell-redis shell-minio observability clean \
        build-backend test-backend build-frontend web-install web-dev-widget web-dev-dashboard \
        run-gateway run-auth run-session

help:
	@echo "EngageFlow Development Orchestration Commands:"
	@echo "  --- Infrastructure Orchestration (Docker) ---"
	@echo "  make up                - Start full stack (DB, Redis, Kafka, Minio, LGTM stack) in background"
	@echo "  make down              - Stop all containers"
	@echo "  make restart           - Restart all containers"
	@echo "  make logs              - Follow logs of all active containers"
	@echo "  make status            - Check status of all containers and healthchecks"
	@echo "  make shell-db          - Open PostgreSQL interactive terminal (psql)"
	@echo "  make shell-redis       - Open Redis CLI interactive terminal"
	@echo "  make shell-minio       - Verify Minio storage API endpoint availability"
	@echo "  make observability     - Display active ports for dashboard/visualization UIs"
	@echo "  make clean             - Stop services and completely delete all volumes/data storage"
	@echo ""
	@echo "  --- Backend Development (Maven & Java 21) ---"
	@echo "  make build-backend     - Compile and package all Spring Boot applications and shared modules"
	@echo "  make test-backend      - Run all unit and integration tests across backend modules"
	@echo "  make run-gateway       - Start Spring Cloud API Gateway locally on port 8080"
	@echo "  make run-auth          - Start Authentication service locally on port 8081"
	@echo "  make run-session       - Start Session management service locally on port 8082"
	@echo ""
	@echo "  --- Frontend Development (React & TypeScript workspaces) ---"
	@echo "  make web-install       - Install dependencies for all apps and library packages"
	@echo "  make build-frontend    - Compile and verify TypeScript bindings across all apps"
	@echo "  make web-dev-widget    - Spin up Customer Call widget in dev mode (localhost:3001)"
	@echo "  make web-dev-dashboard - Spin up Agent Control dashboard in dev mode (localhost:3002)"

# --- Docker Targets ---
up:
	docker-compose up -d

down:
	docker-compose down

restart:
	docker-compose restart

logs:
	docker-compose logs -f

status:
	docker-compose ps

shell-db:
	docker-compose exec postgres psql -U engageflow -d engageflow_db

shell-redis:
	docker-compose exec redis redis-cli

shell-minio:
	@echo "Minio S3 API is active on http://localhost:9000"
	@echo "Minio Console Admin UI is active on http://localhost:9001"
	@echo "Default Access Credentials:"
	@echo "  - Access Key: engageflow_admin"
	@echo "  - Secret Key: engageflow_secure_secret"
	curl -I http://localhost:9000/minio/health/live

observability:
	@echo "EngageFlow Observability Dashboards:"
	@echo "  - Grafana (Visualization Dashboard): http://localhost:3000 (Credentials: admin / admin)"
	@echo "  - Prometheus (Metrics Aggregation): http://localhost:9090"
	@echo "  - Loki (Structured Log Aggregator): http://localhost:3100"
	@echo "  - Tempo (Trace Aggregator API): http://localhost:3200"

clean:
	docker-compose down -v

# --- Backend Targets ---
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

# --- Frontend Targets ---
web-install:
	cd web && npm install

build-frontend:
	cd web && npm run build

web-dev-widget:
	cd web && npm run dev -w customer-widget

web-dev-dashboard:
	cd web && npm run dev -w agent-dashboard
