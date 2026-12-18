# EngageFlow MVP Deployment Strategy & Runbook

**(OCI Always-Free ARM64 + Vercel Hobby + Neon + Upstash)**

This document defines the production MVP deployment topology for **EngageFlow** using zero-cost / free-tier resources while co-existing safely with **Keshamrut** on the shared Oracle Cloud Infrastructure (OCI) VM (`132.226.189.120`).

---

## 1. System Topology

```mermaid
flowchart LR
    Customer(["Customer Browser"]) -->|HTTPS| VercelWidget["Vercel Hobby: customer-widget<br/>(engageflow-widget.vercel.app)"]
    Agent(["Agent Browser"]) -->|HTTPS| VercelDash["Vercel Hobby: agent-dashboard<br/>(engageflow-agent.vercel.app)"]

    VercelWidget -->|REST /api/* & WSS /ws| Nginx["OCI VM: keshamrut-nginx :443<br/>engage-api.keshamrut.in"]
    VercelDash -->|REST /api/* & WSS /ws| Nginx

    subgraph OCI_VM ["OCI Always-Free ARM64 VM (132.226.189.120 - 4 OCPU / 24 GB RAM)"]
        Nginx -->|engageflow-proxy network| GW["engageflow-api-gateway :8080"]
        GW --> Auth["auth-service :8081"]
        GW --> Session["session-service :8082"]
        GW --> Transcript["transcript-service :8084"]
        GW --> Summary["ai-summary-service :8085"]
        GW --> Analytics["analytics-service :8086"]
        Session & Summary <-->|Kafka :9092| Redpanda["Redpanda Single-Node<br/>(ARM64, no Zookeeper)"]
        Analytics <-->|Kafka :9092| Redpanda
    end

    Auth & Session & Transcript & Summary & Analytics -->|SSL JDBC (pool max=4)| Neon[("Neon Postgres<br/>neondb")]
    GW & Auth & Session & Analytics -->|TLS rediss:// :6379| Upstash[("Upstash Redis")]
```

---

## 2. Resource Allocation & MVP Scope

| Layer | Provider / Host | What Runs Here | Memory / Quota Budget |
| :--- | :--- | :--- | :--- |
| **Customer Widget** | **Vercel Hobby** (Project 1) | `web/apps/customer-widget` (Vite + React 18 SPA) | Free tier CDN + HTTPS |
| **Agent Dashboard** | **Vercel Hobby** (Project 2) | `web/apps/agent-dashboard` (Vite + React 18 SPA) | Free tier CDN + HTTPS |
| **API & Microservices** | **OCI VM** (`132.226.189.120`) | `api-gateway`, `auth-service`, `session-service`, `transcript-service`, `ai-summary-service`, `analytics-service` | `6 × 420 MB` max (`-Xmx320m`) ≈ **2.5 GB** |
| **Event Broker** | **OCI VM** (`132.226.189.120`) | Single-node `redpandadata/redpanda:v24.2.11` (ARM64, no Zookeeper) | `768 MB` limit (`--memory=512M`) |
| **PostgreSQL** | **Neon (Free Tier)** | `neondb` shared via per-service Flyway tables (`flyway_schema_history_*`) | `max-pool-size=4` per DB service |
| **Redis** | **Upstash (Free Tier)** | TLS Redis (`rediss://`) for gateway rate-limiting, token blacklist, session cache | Stay within daily command quota |
| **Video / Media** | **JaaS (8x8) / External Jitsi** | Managed WebRTC rooms & JWTs (no Jitsi/Jibri containers on OCI) | Free tier / external |

### What Is Excluded / Deferred in MVP
To stay lightweight on OCI's shared **48 GB NVMe boot volume** and keep Keshamrut fast:
- **Removed from OCI VM:** `postgres`, `redis`, `minio`, `minio-init`, `zookeeper`, `prometheus`, `loki`, `tempo`, `grafana`, `customer-widget`, `agent-dashboard`.
- **Deferred Service:** `recording-service` (`8083`, deferred until cloud/Jibri recording is enabled; Neon S3 credentials in `.env.local` can be wired later).
- **Observability:** Use `docker compose -f docker-compose.mvp.yml logs -f` and `/actuator/health` instead of the LGTM stack.
- **Note on WebSockets (`/ws`):** `RealtimeClient` on the frontend and Nginx proxy rules are pre-wired for `/ws`, while the backend `/ws` push gateway endpoint is pending implementation.

---

## 3. Co-Tenancy Rules on OCI (`132.226.189.120`)

Keshamrut already binds host ports **`80`**, **`443`**, **`3000`**, and **`8080`**. To avoid any conflict:
1. `docker-compose.mvp.yml` binds **zero host ports** for EngageFlow services.
2. All EngageFlow containers communicate on `engageflow-internal`.
3. Only `engageflow-api-gateway` joins the external Docker network `engageflow-proxy`, which `keshamrut-nginx` also joins.
4. Point **`engage-api.keshamrut.in`** in Hostinger DNS (`A` record: `engage-api` → `132.226.189.120`) and issue a Let's Encrypt certificate on OCI (`/etc/letsencrypt/live/engage-api.keshamrut.in/fullchain.pem`), because the existing `*.keshamrut.com` wildcard cert does not cover `.in`.

### Step 3A: Hostinger DNS + Let's Encrypt SSL Setup

1. In **Hostinger hPanel → Domains → `keshamrut.in` → DNS / Nameservers**, add an **A** record:
   - **Name:** `engage-api`
   - **Points to:** `132.226.189.120`
   - **TTL:** `300`
2. On the OCI VM, temporarily add an HTTP-only block for `engage-api.keshamrut.in` to `/home/ubuntu/keshamrut/nginx.conf`, reload Nginx, and run Certbot webroot:

```nginx
    server {
        listen 80;
        server_name engage-api.keshamrut.in;

        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }
    }
```

```bash
docker exec keshamrut-nginx nginx -t && docker exec keshamrut-nginx nginx -s reload
sudo certbot certonly --webroot -w /var/www/certbot -d engage-api.keshamrut.in
```

### Step 3B: Final Nginx Server Block (`keshamrut/nginx.conf`)

Replace the temporary port-80 block inside `http { ... }` in `/home/ubuntu/keshamrut/nginx.conf` (and ensure `keshamrut-nginx` is connected to `engageflow-proxy`):

```nginx
    server {
        listen 80;
        listen 443 ssl;
        server_name engage-api.keshamrut.in;

        ssl_certificate /etc/letsencrypt/live/engage-api.keshamrut.in/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/engage-api.keshamrut.in/privkey.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;
        ssl_prefer_server_ciphers on;

        client_max_body_size 10M;
        resolver 127.0.0.11 valid=30s ipv6=off;

        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }

        # WebSocket channel (ready for live transcript/event push)
        location /ws {
            set $engageflow_upstream http://engageflow-api-gateway:8080;
            proxy_pass $engageflow_upstream;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection $connection_upgrade;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_read_timeout 3600s;
        }

        # EngageFlow REST API & Actuator Health
        location / {
            set $engageflow_upstream http://engageflow-api-gateway:8080;
            proxy_pass $engageflow_upstream;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_connect_timeout 60s;
            proxy_read_timeout 60s;
            proxy_send_timeout 60s;
        }
    }
```

> [!TIP]
> Ensure `keshamrut-nginx` is attached to `engageflow-proxy` (either via `docker network connect engageflow-proxy keshamrut-nginx` or by adding `engageflow-proxy` as an external network to the `nginx` service in Keshamrut's `docker-compose.yml` so container recreations preserve the link).

---

## 4. Neon & Upstash Configuration

### Neon PostgreSQL
- All 5 database-backed MVP services (`auth-service`, `session-service`, `transcript-service`, `ai-summary-service`, `analytics-service`) share `neondb` cleanly because each uses a distinct Flyway history table:
  - `flyway_schema_history_auth`
  - `flyway_schema_history_session`
  - `flyway_schema_history_transcript`
  - `flyway_schema_history_summary`
  - `flyway_schema_history_analytics`
- Each service activates `SPRING_PROFILES_ACTIVE=mvp`, which loads `application-mvp.yml` and caps HikariCP at `maximum-pool-size: 4` (`minimum-idle: 1`, `max-lifetime: 600000`) to stay within Neon free-tier connection limits.
- Use `jdbc:postgresql://<neon-host>/neondb?sslmode=require` (prefer the non-pooler host for `SPRING_DATASOURCE_URL` if Flyway advisory locks have issues on PgBouncer transaction pooling, or use Neon's session-mode/direct endpoint).

### Upstash Redis
- `SPRING_DATA_REDIS_SSL_ENABLED=true` is enabled in `application-mvp.yml` for `api-gateway`, `auth-service`, `session-service`, and `analytics-service`.
- Set `SPRING_DATA_REDIS_HOST`, `SPRING_DATA_REDIS_PORT=6379`, and `SPRING_DATA_REDIS_PASSWORD` from your Upstash console.

---

## 5. Step-by-Step Deployment Runbook

### Available Local Tools
Verified on this workstation:
- `java` & `mvn` (Maven 3.9.11) — build Spring Boot fat JARs locally
- `node` & `npm` — build and typecheck `web/` packages & apps
- `docker` — validate compose and build/inspect images
- `ssh` & `scp` — transfer artifacts and deploy on `ubuntu@132.226.189.120`
- `vercel` CLI — link & deploy both frontend apps to Vercel Hobby

### Phase 1: Local Build & Pre-Flight Verification

```powershell
# 1. Run backend unit/integration tests and build the 6 MVP JARs
mvn test
mvn package -DskipTests -pl services/api-gateway,services/auth-service,services/session-service,services/transcript-service,services/ai-summary-service,services/analytics-service -am

# 2. Validate MVP compose file
docker compose -f docker-compose.mvp.yml config

# 3. Verify frontend typecheck and production builds
cd web
npm run typecheck
npm run build
cd ..
```

### Phase 2: One-Time OCI Networking & Nginx Setup

SSH into `ubuntu@132.226.189.120`:

```bash
# 1. Create the shared proxy bridge network
docker network create engageflow-proxy

# 2. Attach keshamrut-nginx to engageflow-proxy
docker network connect engageflow-proxy keshamrut-nginx

# 3. Create EngageFlow directory on OCI
mkdir -p /home/ubuntu/engageflow
```

Add the `engage-api.keshamrut.in` HTTP challenge block first (Step 3A), issue the certificate with `certbot certonly`, then switch to the SSL server block (Step 3B) inside `/home/ubuntu/keshamrut/nginx.conf`, test, and reload:

```bash
docker exec keshamrut-nginx nginx -t
docker exec keshamrut-nginx nginx -s reload
```

### Phase 3: Package & Deploy Backend to OCI

From Windows PowerShell in `c:\Users\sagar\Code\EngageFlow`:

```powershell
# Package pre-built JARs, Dockerfiles, and MVP compose (JARs are platform-independent Java bytecode)
tar -czf engageflow_mvp.tar.gz `
  docker-compose.mvp.yml `
  .env.mvp.example `
  services/api-gateway/Dockerfile `
  services/api-gateway/target/*.jar `
  services/auth-service/Dockerfile `
  services/auth-service/target/*.jar `
  services/session-service/Dockerfile `
  services/session-service/target/*.jar `
  services/transcript-service/Dockerfile `
  services/transcript-service/target/*.jar `
  services/ai-summary-service/Dockerfile `
  services/ai-summary-service/target/*.jar `
  services/analytics-service/Dockerfile `
  services/analytics-service/target/*.jar

scp engageflow_mvp.tar.gz ubuntu@132.226.189.120:~/engageflow/
```

On the OCI VM (`ubuntu@132.226.189.120`):

```bash
cd ~/engageflow
tar -xzf engageflow_mvp.tar.gz
cp -n .env.mvp.example .env
# Edit .env with Neon, Upstash, JWT_SECRET, CORS_ALLOWED_ORIGIN_PATTERNS, Jitsi, and API keys
nano .env

# Build ARM64 JRE images and start containers
docker compose -f docker-compose.mvp.yml up -d --build

# Watch startup & health status
docker compose -f docker-compose.mvp.yml ps
docker compose -f docker-compose.mvp.yml logs -f api-gateway
```

### Phase 4: Deploy Frontends to Vercel Hobby

Both apps live inside the `web/` npm workspace monorepo and ship `vercel.json` rewrites:
- `/api/:path*` → `https://engage-api.keshamrut.in/api/:path*` (avoids CORS for REST calls even when `VITE_API_URL` is empty)
- `/(.*)` → `/index.html` (SPA history fallback)

#### Option A: Vercel Dashboard (Git Integration)
Create **2 separate Vercel projects** pointing to this repository, both with **Root Directory = `web`**:

| Setting | Project 1 (`customer-widget`) | Project 2 (`agent-dashboard`) |
| :--- | :--- | :--- |
| **Root Directory** | `web` | `web` |
| **Install Command** | `npm install` | `npm install` |
| **Build Command** | `npm run build --workspace=customer-widget` | `npm run build --workspace=agent-dashboard` |
| **Output Directory** | `apps/customer-widget/dist` | `apps/agent-dashboard/dist` |
| **Env: `VITE_WS_URL`** | `wss://engage-api.keshamrut.in/ws` | `wss://engage-api.keshamrut.in/ws` |
| **Env: `VITE_API_URL`** | *(leave empty to use `/api/*` Vercel rewrite, or set `https://engage-api.keshamrut.in`)* | *(leave empty or set `https://engage-api.keshamrut.in`)* |

#### Option B: Vercel CLI (from `web/` on this machine)

```powershell
cd web
vercel login

# Deploy Customer Widget (https://engageflow-widget.vercel.app)
vercel deploy --cwd web --project engageflow-widget -A web/apps/customer-widget/vercel.json --build-env VITE_WS_URL=wss://engage-api.keshamrut.in/ws --prod --yes

# Deploy Agent Dashboard (https://engageflow-agent.vercel.app)
vercel deploy --cwd web --project engageflow-agent -A web/apps/agent-dashboard/vercel.json --build-env VITE_WS_URL=wss://engage-api.keshamrut.in/ws --prod --yes
```

*(When using Vercel CLI on an npm workspace, set the project Root Directory to `web` in Vercel Dashboard -> Project Settings -> Build & Development Settings so workspace packages `api-client`, `auth`, `design-system`, `jitsi-adapter`, `realtime-client`, and `telemetry` resolve cleanly.)*

---

## 6. Post-Deploy Verification Checklist

1. **Gateway Health:**
   ```bash
   curl -i https://engage-api.keshamrut.in/actuator/health
   ```
   Expected: `HTTP/2 200` with `"status":"UP"`.
2. **Keshamrut Non-Regression:**
   ```bash
   curl -I https://keshamrut.com
   ```
   Expected: `HTTP/2 200`.
3. **CORS Preflight (`engageflow-widget.vercel.app`):**
   ```bash
   curl -i -X OPTIONS https://engage-api.keshamrut.in/api/v1/sessions \
     -H "Origin: https://engageflow-widget.vercel.app" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: Authorization,Content-Type"
   ```
   Expected: `200 OK` with `Access-Control-Allow-Origin: https://engageflow-widget.vercel.app`.
4. **Neon Flyway Schema History:** Confirm `flyway_schema_history_auth`, `flyway_schema_history_session`, `flyway_schema_history_transcript`, `flyway_schema_history_summary`, and `flyway_schema_history_analytics` exist in `neondb`.
5. **OCI Memory Headroom:** Run `docker stats --no-stream` on OCI and confirm total EngageFlow + Keshamrut RAM stays well under the 24 GB host capacity (~6 GB total combined).
