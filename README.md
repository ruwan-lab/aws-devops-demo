# DevOps Demo Application

A production-quality Node.js Task Management REST API, designed as a foundation for cloud-native DevOps demonstrations. Built with Express.js, Docker, and clean architecture patterns.

---

## Project Description

This application provides a complete REST API for managing tasks (CRUD, search, status updates). It uses a JSON-file persistence layer with the Repository Pattern, making the data store swappable (PostgreSQL, DynamoDB) without modifying business logic or controllers.

### Key Features

- Full CRUD REST API with Joi validation
- Search tasks by title or description
- Mark tasks as completed
- Health check and version endpoints
- Structured logging (Winston — console + file)
- Security middleware (Helmet, CORS, Rate Limiting)
- Multi-stage Docker build with non-root user
- Jest test suite with supertest

---

## Folder Structure

```
awsnodejs/
├── .github/
│   └── workflows/               # GitHub Actions (future)
├── backend/
│   ├── data/                    # JSON data files (persisted)
│   ├── logs/                    # Application and error logs
│   ├── src/
│   │   ├── config/              # Centralised configuration + logger
│   │   ├── controllers/         # HTTP request handlers
│   │   ├── middleware/           # Joi validation, error handling, logging
│   │   ├── models/              # Task shape, enums, validation schemas
│   │   ├── repositories/        # JSON-file data access (Repository Pattern)
│   │   ├── routes/              # Route definitions
│   │   ├── services/            # Business logic layer
│   │   ├── utils/               # Response helpers
│   │   ├── app.js               # Express app factory
│   │   └── server.js            # Entry point
│   ├── tests/                   # Jest integration tests
│   ├── Dockerfile
│   ├── jest.config.js
│   ├── package.json
│   └── .env.example
├── docs/                        # Architecture diagrams, screenshots
├── scripts/                     # Deployment scripts (future)
├── terraform/                   # Infrastructure as Code (Stage 2)
├── docker-compose.yml           # Docker Compose orchestration
├── .gitignore
├── LICENSE
└── README.md
```

---

## Installation

### Prerequisites

- **Node.js 22 LTS** or later
- **npm 10+**
- **Docker** and **Docker Compose** (optional, for containerised runs)

### Setup

```bash
# Clone the repository
git clone <repo-url>
cd awsnodejs

# Copy environment file
cp backend/.env.example backend/.env

# Install dependencies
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

Verify:

```bash
curl http://localhost:3000/api/health
```

---

## Run With Docker

Run from the **project root** (`awsnodejs/`):

```bash
# Build and start
docker compose up --build

# Or detached
docker compose up -d --build

# View logs
docker compose logs -f backend

# Stop
docker compose down
```

---

## Docker Commands

| Command | Description |
|---------|-------------|
| `docker compose up --build` | Build image and start container |
| `docker compose up -d` | Start in detached mode |
| `docker compose down` | Stop and remove container |
| `docker compose down -v` | Also remove volumes (data, logs) |
| `docker compose logs -f backend` | Follow backend logs |
| `docker compose exec backend sh` | Open a shell inside the container |
| `docker compose ps` | Show container status |
| `docker compose restart` | Restart the service |

### Docker image details

- **Base image:** `node:22-alpine`
- **Multi-stage build** keeps the final image small (~160 MB)
- **Non-root user** `nodejs` (UID 1001)
- **Health check** polls `/api/health` every 30 seconds
- **Port:** 3000

---

## API Endpoints

### Health & Version

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check (status, uptime, hostname) |
| GET | `/api/version` | Application name, version, environment |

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

Error responses:

```json
{
  "success": false,
  "error": "Human-readable error message",
  "details": []
}
```

---

## Example API Requests

### 1. Health Check

```bash
curl http://localhost:3000/api/health
```

Response:

```json
{
  "success": true,
  "data": {
    "status": "UP",
    "version": "1.0.0",
    "hostname": "a1b2c3d4e5f6",
    "uptime": "42s",
    "timestamp": "2026-07-28T12:00:00.000Z"
  }
}
```

### 2. Create a Task

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Deploy to production","description":"Set up CI/CD pipeline","priority":"high"}'
```

Response:

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Deploy to production",
    "description": "Set up CI/CD pipeline",
    "status": "pending",
    "priority": "high",
    "createdAt": "2026-07-28T12:00:00.000Z",
    "updatedAt": "2026-07-28T12:00:00.000Z"
  }
}
```

### 3. List All Tasks

```bash
curl http://localhost:3000/api/tasks
```

### 4. Get a Single Task

```bash
curl http://localhost:3000/api/tasks/{id}
```

### 5. Update a Task

```bash
curl -X PUT http://localhost:3000/api/tasks/{id} \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress"}'
```

### 6. Mark Task Complete

```bash
curl -X PATCH http://localhost:3000/api/tasks/{id}/complete
```

### 7. Search Tasks

```bash
curl "http://localhost:3000/api/tasks?search=deploy"
```

### 8. Delete a Task

```bash
curl -X DELETE http://localhost:3000/api/tasks/{id}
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
| `CORS_ORIGIN` | `*` | Allowed CORS origin |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window (15 min) |
| `RATE_LIMIT_MAX` | `100` | Max requests per window |

---

## Architecture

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

| Stage | Description |
|-------|-------------|
| **Stage 1** ✓ | Local Dockerised Node.js application (current) |
| **Stage 2** | AWS infrastructure with Terraform (VPC, ECS, ALB, RDS) |
| **Stage 3** | CI/CD pipeline with AWS CodePipeline and CodeBuild |
| **Stage 4** | Observability with CloudWatch Logs, Metrics, and X-Ray |
| **Stage 5** | Auto Scaling and Load Testing |
| **Stage 6** | DevSecOps — SAST, DAST, SCA, vulnerability scanning |
| **Stage 7** | Kubernetes deployment (EKS) |

---

## License

MIT — see [LICENSE](LICENSE) for details.
