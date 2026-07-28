# DevOps Demo Application

A production-quality Node.js Task Management REST API, designed as a foundation for cloud-native DevOps demonstrations. Built with Express.js, Docker, Nginx reverse proxy, and clean architecture patterns.

---

## Project Description

This application provides a complete REST API for managing tasks (CRUD, search, status updates). It uses a JSON-file persistence layer with the Repository Pattern, making the data store swappable (PostgreSQL, DynamoDB) without modifying business logic or controllers.

### Key Features

- Full CRUD REST API with Joi validation
- Search tasks by title or description
- Mark tasks as completed
- Health, liveness, and readiness endpoints
- Nginx reverse proxy with gzip, caching, security headers
- Structured JSON logging (Winston — console + file)
- Request ID propagation for distributed tracing
- Security middleware (Helmet, CORS, Rate Limiting)
- Multi-stage Docker build with non-root user
- Jest test suite with supertest

---

## Architecture

### Docker Architecture (Stage 2)

```
                   Internet
                       │
                       ▼
              ┌────────────────┐
              │     Nginx       │  Port 80
              │  Reverse Proxy  │  gzip, caching, security headers
              │  nginx:alpine   │  JSON access logs
              └───────┬────────┘
                      │
          app-network (bridge)
                      │
                      ▼
              ┌────────────────┐
              │   Node.js API   │  Port 3000 (internal only)
              │   Express.js    │  Task CRUD, health probes
              │   node:22-alpine│  Repository Pattern
              └───────┬────────┘
                      │
              ┌───────┴────────┐
              │  Named Volumes  │
              │  data/  logs/   │
              └────────────────┘
```

### Request Flow

```
Client → Nginx (port 80)
           │
           ├─ /health ──────────→ Backend /api/health  (cached 5s)
           ├─ /live ────────────→ Backend /api/live
           ├─ /ready ───────────→ Backend /api/ready
           └─ /api/* ───────────→ Backend /api/*
```

- Nginx handles gzip compression, security headers, rate limiting, and structured access logging
- Backend Node.js container is **not exposed** to the host — only reachable through Nginx
- Request IDs (UUID v4) propagate from Nginx → Express → response headers, enabling end-to-end tracing
- Logs are structured JSON with timestamps, request IDs, client IPs, and response times

---

## Folder Structure

```
awsnodejs/
├── .github/
│   └── workflows/               # GitHub Actions (future)
├── backend/
│   ├── data/                    # JSON data files (persisted via named volume)
│   ├── logs/                    # Application and error logs
│   ├── src/
│   │   ├── config/              # Centralised configuration + logger
│   │   │   ├── index.js
│   │   │   └── logger.js
│   │   ├── controllers/         # HTTP request handlers
│   │   │   ├── health.controller.js
│   │   │   └── task.controller.js
│   │   ├── middleware/           # Validation, error handling, request ID, logging
│   │   │   ├── error.middleware.js
│   │   │   ├── requestId.middleware.js
│   │   │   ├── requestLogger.middleware.js
│   │   │   └── validate.middleware.js
│   │   ├── models/              # Task shape, enums, validation schemas
│   │   ├── repositories/        # JSON-file data access (Repository Pattern)
│   │   ├── routes/              # Route definitions
│   │   ├── services/            # Business logic layer
│   │   ├── utils/               # Response helpers
│   │   ├── app.js               # Express app factory
│   │   └── server.js            # Entry point
│   ├── tests/                   # Jest integration tests
│   ├── Dockerfile               # Multi-stage (base → production / development)
│   ├── jest.config.js
│   ├── package.json
│   └── .env.example
├── nginx/
│   ├── Dockerfile               # Nginx reverse proxy image
│   └── nginx.conf               # Reverse proxy configuration
├── docs/                        # Architecture diagrams, screenshots
├── scripts/                     # Deployment scripts (future)
├── terraform/                   # Infrastructure as Code (Stage 3)
├── docker-compose.yml           # Two-service orchestration
├── .gitignore
├── LICENSE
└── README.md
```

---

## Installation

### Prerequisites

- **Node.js 22 LTS** or later
- **npm 10+**
- **Docker** and **Docker Compose**

### Setup

```bash
# Clone the repository
git clone <repo-url>
cd awsnodejs

# Copy environment file
cp backend/.env.example backend/.env

# Install dependencies (for local development / testing)
cd backend && npm install
```

---

## Run Without Docker

```bash
cd backend
npm start

# Or with hot-reload (Node.js --watch)
npm run dev
```

The server starts on `http://localhost:3000`.

---

## Run With Docker (Production Mode)

Run from the **project root** (`awsnodejs/`):

```bash
# Build and start both containers (Nginx + Backend)
docker compose up --build

# Or detached
docker compose up -d --build

# View all logs
docker compose logs -f

# View backend logs only
docker compose logs -f backend

# View nginx logs only
docker compose logs -f nginx

# Stop everything
docker compose down

# Stop and remove volumes (data + logs)
docker compose down -v
```

Access the application through **Nginx on port 80**:

```bash
curl http://localhost/health
curl http://localhost/api/tasks
```

> **Note:** The backend container is NOT exposed to the host. All traffic goes through Nginx.

---

## Docker Commands

| Command | Description |
|---------|-------------|
| `docker compose up --build` | Build images and start all services |
| `docker compose up -d` | Start in detached mode |
| `docker compose down` | Stop and remove all containers |
| `docker compose down -v` | Also remove named volumes |
| `docker compose ps` | Show container status |
| `docker compose logs -f` | Follow all logs |
| `docker compose logs -f backend` | Follow backend logs only |
| `docker compose logs -f nginx` | Follow nginx logs only |
| `docker compose exec backend sh` | Open a shell inside backend |
| `docker compose exec nginx sh` | Open a shell inside nginx |
| `docker compose restart` | Restart all services |

### Container Details

| Service | Image | Port | User | Health Check |
|---------|-------|------|------|-------------|
| `nginx` | `nginx:alpine` | 80 (host) | `nginx` | `/health` every 15s |
| `backend` | `node:22-alpine` | 3000 (internal) | `nodejs` (1001) | `/api/health` every 30s |

---

## Nginx Configuration

The Nginx reverse proxy (`nginx/nginx.conf`) provides:

- **Gzip compression** — JSON and text responses compressed at level 6
- **Security headers** — `X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`, `Referrer-Policy`
- **Server version hiding** — `server_tokens off`
- **Rate limiting** — 30 req/s per IP with burst of 20
- **Request size limits** — 2 MB body, 128 KB buffer
- **Proxy timeouts** — 10s connect, 30s send/read
- **Health endpoint caching** — 5-second TTL on `/health` responses
- **Structured JSON access logs** — ready for CloudWatch / ELK / Splunk
- **Request ID forwarding** — `X-Request-ID` header propagated through the stack

---

## API Endpoints

### Health Probes

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Full health probe (status, uptime, memory, CPU) |
| GET | `/live` | Liveness probe (process alive?) |
| GET | `/ready` | Readiness probe (ready for traffic?) |
| GET | `/api/health` | Backend health (detailed — memory, CPU, version) |
| GET | `/api/live` | Backend liveness |
| GET | `/api/ready` | Backend readiness |

### Tasks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | List all tasks (supports `?search=`) |
| GET | `/api/tasks/:id` | Get a single task by ID |
| POST | `/api/tasks` | Create a new task |
| PUT | `/api/tasks/:id` | Update an existing task |
| DELETE | `/api/tasks/:id` | Delete a task |
| PATCH | `/api/tasks/:id/complete` | Mark a task as completed |

### Task Object

```json
{
  "id": "uuid-v4",
  "title": "string (1-200 chars, required)",
  "description": "string (optional, max 2000 chars)",
  "status": "pending | in_progress | completed",
  "priority": "low | medium | high",
  "createdAt": "ISO 8601 timestamp",
  "updatedAt": "ISO 8601 timestamp"
}
```

### Response Envelope

All responses follow this shape:

```json
{
  "success": true,
  "data": { },
  "meta": { "count": 1 }
}
```

Error responses include a `requestId` for tracing:

```json
{
  "success": false,
  "error": "Human-readable error message",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "details": []
}
```

---

## Example API Requests

All requests go through Nginx on port 80:

```bash
# Health check (cached 5s, includes memory + CPU info)
curl http://localhost/health

# Liveness probe
curl http://localhost/live

# Readiness probe
curl http://localhost/ready

# Create a task
curl -X POST http://localhost/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Deploy to production","description":"Set up CI/CD pipeline","priority":"high"}'

# List all tasks
curl http://localhost/api/tasks

# Search tasks
curl "http://localhost/api/tasks?search=deploy"

# Mark task complete
curl -X PATCH http://localhost/api/tasks/{id}/complete

# Delete a task
curl -X DELETE http://localhost/api/tasks/{id}
```

---

## Testing

```bash
cd backend

# Run tests once
npm test

# Run tests with coverage report
npm run test:coverage

# Watch mode (re-run on file changes)
npx jest --watchAll
```

---

## Configuration

All configuration is driven by environment variables. Copy `backend/.env.example` to `backend/.env` and adjust as needed.

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Application environment |
| `PORT` | `3000` | HTTP server port |
| `APP_NAME` | `DevOps Demo Application` | Application display name |
| `APP_VERSION` | `1.0.0` | Current version |
| `LOG_LEVEL` | `debug` | Winston log level |
| `LOG_JSON` | `false` | Console output as structured JSON |
| `CORS_ORIGIN` | `*` | Allowed CORS origin |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window (15 min) |
| `RATE_LIMIT_MAX` | `100` | Max requests per window |

---

## Architecture Principles

This application follows clean architecture principles with clear separation of concerns:

```
HTTP Layer (routes, controllers)
    ↓
Business Logic Layer (services)
    ↓
Data Access Layer (repositories)
    ↓
Storage (JSON files — swappable)
```

- **Routes** define the URL structure and HTTP verbs
- **Controllers** extract request data and format responses
- **Services** contain business rules and orchestration logic
- **Repositories** handle all data persistence (Repository Pattern)
- **Models** define data shapes, enums, and validation schemas

The Repository Pattern means you can swap the data store (MySQL, PostgreSQL, DynamoDB) by replacing only the repository module — everything above it stays the same.

---

## Future Roadmap

| Stage | Status | Description |
|-------|--------|-------------|
| **Stage 1** | ✓ | Local Dockerised Node.js application |
| **Stage 2** | ✓ | Two-container architecture with Nginx reverse proxy |
| **Stage 3** | | AWS infrastructure with Terraform (VPC, ECS, ALB, RDS) |
| **Stage 4** | | CI/CD pipeline with AWS CodePipeline and CodeBuild |
| **Stage 5** | | Observability with CloudWatch Logs, Metrics, and X-Ray |
| **Stage 6** | | Auto Scaling and Load Testing |
| **Stage 7** | | DevSecOps — SAST, DAST, SCA, vulnerability scanning |
| **Stage 8** | | Kubernetes deployment (EKS) |

---

## License

MIT — see [LICENSE](LICENSE) for details.
