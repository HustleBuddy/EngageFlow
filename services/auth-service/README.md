# Auth Service - CX Platform

The **Auth Service** is a core multi-tenant security and identity microservice. It is responsible for user registration, authentication, stateless JWT access token signing, refresh token rotation, Role-Based Access Control (RBAC), and tenant isolation enforcement.

---

## Service Responsibilities

- **Multi-Tenant Authentication**: Verifies credentials statelessly against tenant boundaries. Usernames and emails are unique **within** each tenant, allowing same usernames (e.g. `admin`) to safely exist on different tenants.
- **Stateless JWT Issuance**: Signs secure JWT access tokens containing `tenantId` and `roles`. Inbound filters extract these claims to establish the ThreadLocal `TenantContext` and the Spring `SecurityContextHolder`.
- **Refresh Token Rotation (RTR)**: Rotates refresh tokens on every exchange to block replay attacks.
- **Breach Containment**: If a revoked refresh token is presented, indicating potential token theft, the system automatically revokes **all** active tokens for the user in PostgreSQL and invalidates their sessions in Redis.
- **Role-Based Access Control (RBAC)**: Enforces method-level and route-level authorization for platform actors: `CUSTOMER`, `AGENT`, `SUPERVISOR`, `ADMIN`.

---

## Technical Architecture

The service is engineered using **Hexagonal Architecture (Ports & Adapters)**, ensuring decoupling between core domain rules and external infrastructure dependencies:

```text
       ┌────────────────────────────────────────────────────────┐
       │                      Inbound REST                      │
       │                 (e.g., AuthController)                 │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Invokes)
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                     Inbound Ports                      │
       │       (e.g., LoginUseCase, RefreshTokenUseCase)        │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Implemented by)
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                   Application Services                 │
       │     (e.g., LoginService, RefreshTokenService)          │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Accesses)
                                   ▼
       ┌───────────────────────────┴────────────────────────────┐
       │                      Domain Model                      │
       │          (e.g., Tenant, User, RefreshToken)            │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Delegates outbound calls via)
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                     Outbound Ports                     │
       │    (e.g., UserRepositoryPort, TokenCachePort)          │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Implemented by Adapters)
                                   ▼
       ┌───────────────────────────┴────────────────────────────┐
       │                   Outbound Adapters                    │
       │         (AuthPersistenceAdapter, RedisTokenCache)      │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Interacts with)
         ┌─────────────────────────┴──────────────────────────┐
         ▼                                                   ▼
 ┌──────────────┐                                    ┌──────────────┐
 │  PostgreSQL  │                                    │  Redis Cache │
 └──────────────┘                                    └──────────────┘
```

---

## Database Schema & Migrations

The service uses Flyway for schema evolution, utilizing composite constraints to partition user credentials by tenant:

### `tenants`
- `id` (UUID, Primary Key)
- `name` (VARCHAR, Unique Name)
- `status` (VARCHAR, `ACTIVE` or `SUSPENDED`)
- `created_at`, `updated_at` (TIMESTAMPTZ)

### `users`
- `id` (UUID, Primary Key)
- `tenant_id` (UUID, Foreign Key, Indexed) - Partitions users for tenant isolation.
- `username` (VARCHAR, Composite Unique with `tenant_id`)
- `password_hash` (VARCHAR, BCrypt Hashed)
- `email` (VARCHAR, Composite Unique with `tenant_id`)
- `role` (VARCHAR, `CUSTOMER`, `AGENT`, `SUPERVISOR`, `ADMIN`)
- `status` (VARCHAR, `ACTIVE`, `INACTIVE`)
- `created_at`, `updated_at` (TIMESTAMPTZ)

### `refresh_tokens`
- `id` (UUID, Primary Key)
- `tenant_id` (UUID, Indexed)
- `user_id` (UUID, Foreign Key)
- `token` (VARCHAR, Unique, Indexed)
- `expiry_date` (TIMESTAMPTZ)
- `revoked` (BOOLEAN)
- `replaced_by_token` (VARCHAR, Holds rotated token string)
- `created_at` (TIMESTAMPTZ)

---

## Redis Caching and Blacklisting

We leverage **Redis** for quick token validity validation and active blacklisting:

### 1. Active Token Cache
Stores active refresh tokens mapping back to user context.
- **Key Convention**: `tenant:{tenantId}:auth:refresh-token:{token}`
- **Value**: `userId`
- **TTL**: Extends for the duration of `refreshExpirationMs`

### 2. Token Blacklist
Prevents old rotated refresh tokens or logged-out sessions from hitting the database if re-submitted.
- **Key Convention**: `auth:blacklist-token:{token}`
- **Value**: `revoked`

---

## API Specifications

All routes are prefix-mapped to `/api/v1/auth`.

### 1. Acquire Tokens (Login)
Authenticates credentials and returns token sets.
- **HTTP Method**: `POST /api/v1/auth/login` (alias of `/token`)
- **Request Payload**:
  ```json
  {
    "username": "admin",
    "password": "admin123",
    "tenantId": "8d0938f0-9e33-4fd5-b742-0ecb75fd8538"
  }
  ```
- **Response Payload**:
  ```json
  {
    "token": "<signed-access-jwt-string>",
    "refreshToken": "<rotated-refresh-token-string>",
    "tokenType": "Bearer",
    "expiresIn": 86400000
  }
  ```

### 2. Rotate Tokens
Exchanges an active refresh token for a brand new rotated pair.
- **HTTP Method**: `POST /api/v1/auth/refresh`
- **Request Payload**:
  ```json
  {
    "refreshToken": "<active-refresh-token-string>"
  }
  ```

### 3. Register Customer (Public Intake)
Public intake registration mapping accounts directly to the `CUSTOMER` role.
- **HTTP Method**: `POST /api/v1/auth/register/customer`

### 4. Register Staff (Admin Secured)
Highly protected route to create system operators (`AGENT`, `SUPERVISOR`, `ADMIN`).
- **HTTP Method**: `POST /api/v1/auth/register/staff`
- **Headers**:
  - `Authorization`: `Bearer <admin-jwt-token>`

---

## Local Development & Compilation

### Requirements
- **Java**: 21
- **Maven**: 3.9+
- **Docker**: For running Postgres/Redis (refer to root `docker-compose.yml`)

### Compilation and Testing
Run maven clean builds from the root monorepo. Tests use in-memory H2 configuration profiles automatically, allowing build tasks to run completely independent of external docker dependencies:
```bash
mvn clean test -pl services/auth-service -am
```

### Running Locally
To spin up the service standalone on port `8081`:
```bash
mvn -pl services/auth-service spring-boot:run
```
Once running, Swagger UI documentation is accessible at:
`http://localhost:8081/swagger-ui/index.html`

---

## Seed Data
In `dev` or `test` profiles, the application automatically seeds a default tenant (`8d0938f0-9e33-4fd5-b742-0ecb75fd8538`) and default users to simplify local developer onboarding:
* **Admin**: `admin` / `admin123`
* **Agent**: `agent` / `agent123`
* **Supervisor**: `supervisor` / `supervisor123`
* **Customer**: `customer` / `customer123`
