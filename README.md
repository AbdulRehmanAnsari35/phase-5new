# Phase V Platform - Quick Start Guide

## Prerequisites

- **Docker Desktop** (with Docker Compose)
- **Node.js 20+** (for local development)
- **Git**

## Quick Start

### Option 1: Docker Compose (Recommended)

Start all services with one command:

```bash
docker-compose up --build
```

This will start:
- PostgreSQL database (port 5432)
- Redis cache (port 6379)
- Task Service (port 3001)
- Reminder Service (port 3002)
- Recurring Service (port 3003)

### Option 2: Local Development

#### 1. Start Infrastructure

```bash
docker-compose up postgres redis
```

#### 2. Install Dependencies & Start Services

```bash
# Task Service
cd services/task-service
npm install
npm run dev

# Reminder Service (new terminal)
cd services/reminder-service
npm install
npm run dev

# Recurring Service (new terminal)
cd services/recurring-service
npm install
npm run dev

# Frontend UI (new terminal)
cd frontend
npm install
npm run dev
```

## Access Points

| Service | URL | Health Check |
|---------|-----|--------------|
| **Frontend UI** 🎨 | http://localhost:5173 | http://localhost:5173 |
| Task Service | http://localhost:3001 | http://localhost:3001/health |
| Reminder Service | http://localhost:3002 | http://localhost:3002/health |
| Recurring Service | http://localhost:3003 | http://localhost:3003/health |
| PostgreSQL | localhost:5432 | - |
| Redis | localhost:6379 | - |

## API Endpoints

### Task Service

```bash
# Get all tasks
curl http://localhost:3001/api/v1/tasks

# Create a task
curl -X POST http://localhost:3001/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"My Task","description":"Test task"}'

# Get task by ID
curl http://localhost:3001/api/v1/tasks/{id}

# Update task
curl -X PUT http://localhost:3001/api/v1/tasks/{id} \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated Task"}'

# Delete task
curl -X DELETE http://localhost:3001/api/v1/tasks/{id}
```

### Reminder Service

```bash
# Get all reminders
curl http://localhost:3002/api/v1/reminders

# Create a reminder
curl -X POST http://localhost:3002/api/v1/reminders \
  -H "Content-Type: application/json" \
  -d '{"title":"My Reminder","scheduled_at":"2026-02-21T10:00:00Z"}'
```

### Recurring Service

```bash
# Get all recurring tasks
curl http://localhost:3003/api/v1/recurring

# Create a recurring task
curl -X POST http://localhost:3003/api/v1/recurring \
  -H "Content-Type: application/json" \
  -d '{"name":"Daily Standup","cron_expression":"0 9 * * *"}'
```

## Environment Variables

Copy `.env.example` to `.env.local` in each service directory:

```bash
cd services/task-service
cp .env.example .env.local
```

## Stop Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (fresh start)
docker-compose down -v
```

## View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f task-service
```

## Database Access

```bash
# Connect to PostgreSQL
docker exec -it phase5-postgres psql -U admin -d phase5

# View tables
\dt

# Query tasks
SELECT * FROM tasks;
```

## Redis Access

```bash
# Connect to Redis
docker exec -it phase5-redis redis-cli

# Test connection
PING

# View keys
KEYS *
```

## Troubleshooting

### Port Already in Use

If ports are in use, stop conflicting services or change ports in `docker-compose.yml`.

### Database Connection Issues

Ensure PostgreSQL is running:
```bash
docker-compose ps
```

### Service Not Starting

Check logs:
```bash
docker-compose logs task-service
```

## Next Steps

1. ✅ Services are running
2. 📝 Implement business logic in services
3. 🧪 Write and run tests
4. 🚀 Deploy to Kubernetes

## Documentation

- [Project Structure](PROJECT_STRUCTURE.md)
- [Architecture](SP.CONSTITUTION.md)
- [Specification](SP.SPECIFY.md)
- [Implementation Plan](SP.PLAN.md)

---

**Happy Coding!** 🚀
