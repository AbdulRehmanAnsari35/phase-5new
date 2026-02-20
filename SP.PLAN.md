# SP.PLAN — Phase V Implementation & Execution Plan

**Document Version:** 1.0.0  
**Status:** Approved  
**Date:** February 19, 2026  
**Based On:** SP.CONSTITUTION.md, SP.SPECIFY.md  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Implementation Overview](#2-implementation-overview)
3. [Phase 0: Foundation & Environment Setup](#3-phase-0-foundation--environment-setup)
4. [Phase 1: Core Infrastructure](#4-phase-1-core-infrastructure)
5. [Phase 2: Task Service Development](#5-phase-2-task-service-development)
6. [Phase 3: Reminder Service Development](#6-phase-3-reminder-service-development)
7. [Phase 4: Recurring Service Development](#7-phase-4-recurring-service-development)
8. [Phase 5: Event Integration & Messaging](#8-phase-5-event-integration--messaging)
9. [Phase 6: Advanced Features](#9-phase-6-advanced-features)
10. [Phase 7: Testing & Quality Assurance](#10-phase-7-testing--quality-assurance)
11. [Phase 8: Local Kubernetes Deployment](#11-phase-8-local-kubernetes-deployment)
12. [Phase 9: Production Cloud Deployment](#12-phase-9-production-cloud-deployment)
13. [Phase 10: Monitoring & Operations](#13-phase-10-monitoring--operations)
14. [Testing Strategy](#14-testing-strategy)
15. [Optimization Roadmap](#15-optimization-roadmap)
16. [Risk Management](#16-risk-management)
17. [Timeline & Milestones](#17-timeline--milestones)

---

## 1. Executive Summary

### 1.1 Purpose

This document provides a comprehensive, sequential execution roadmap for building the Phase V platform from zero to full production deployment. It breaks down development into manageable phases with clear objectives, deliverables, dependencies, and validation criteria.

### 1.2 Execution Principles

- **Sequential Development**: Build components in order to avoid circular dependencies
- **Incremental Integration**: Test each component before integrating with others
- **Validation at Each Stage**: No phase completes without passing validation criteria
- **Rollback Capability**: Each deployment stage includes rollback procedures
- **Documentation First**: Update docs before moving to next phase

### 1.3 Development Order

```
Infrastructure → Task Service → Reminder Service → Recurring Service → Events → Advanced Features
      ↓                ↓                ↓                 ↓              ↓           ↓
   Foundation    Core Business    Notification     Automation      Integration   Polish
```

---

## 2. Implementation Overview

### 2.1 Phase Dependencies

```mermaid
graph TD
    P0[Phase 0: Foundation] --> P1[Phase 1: Infrastructure]
    P1 --> P2[Phase 2: Task Service]
    P1 --> P3[Phase 3: Reminder Service]
    P1 --> P4[Phase 4: Recurring Service]
    P2 --> P5[Phase 5: Events]
    P3 --> P5
    P4 --> P5
    P5 --> P6[Phase 6: Advanced Features]
    P6 --> P7[Phase 7: Testing]
    P7 --> P8[Phase 8: Local K8s]
    P8 --> P9[Phase 9: Production]
    P9 --> P10[Phase 10: Operations]
```

### 2.2 Phase Matrix

| Phase | Name | Duration | Team Size | Critical Path |
|-------|------|----------|-----------|---------------|
| 0 | Foundation & Environment | 1 week | 2 engineers | Yes |
| 1 | Core Infrastructure | 2 weeks | 3 engineers | Yes |
| 2 | Task Service | 3 weeks | 3 engineers | Yes |
| 3 | Reminder Service | 2 weeks | 2 engineers | No |
| 4 | Recurring Service | 2 weeks | 2 engineers | No |
| 5 | Event Integration | 2 weeks | 3 engineers | Yes |
| 6 | Advanced Features | 3 weeks | 3 engineers | No |
| 7 | Testing & QA | 2 weeks | 4 engineers | Yes |
| 8 | Local K8s Deployment | 1 week | 2 engineers | Yes |
| 9 | Production Deployment | 2 weeks | 3 engineers | Yes |
| 10 | Monitoring & Operations | 2 weeks | 2 engineers | No |

**Total Estimated Duration:** 22 weeks (~5.5 months)

---

## 3. Phase 0: Foundation & Environment Setup

**Duration:** Week 1  
**Team:** 2 engineers  
**Goal:** Establish development environment and project structure

### 3.1 Objectives

- [ ] Set up development workstations with required tools
- [ ] Initialize project repository and structure
- [ ] Configure development environment variables
- [ ] Establish coding standards and conventions
- [ ] Set up initial documentation framework

### 3.2 Tasks

#### 3.2.1 Tool Installation (Day 1-2)

```bash
# Required tools checklist
□ Docker Desktop 4.25+ (or Rancher Desktop)
□ Kubernetes CLI (kubectl) 1.29+
□ Helm 3.14+
□ Node.js 20 LTS
□ npm 10+
□ Git 2.40+
□ Visual Studio Code / JetBrains IDE
□ Dapr CLI 1.12+
□ Redis 7+ (for local development)
□ PostgreSQL 15+ (for local development)
```

**Validation:**
```bash
docker --version          # Should output version
kubectl version --client  # Should show client version
node --version            # Should show v20.x.x
npm --version             # Should show 10.x.x
dapr --version            # Should show 1.12.x
```

#### 3.2.2 Repository Initialization (Day 2-3)

```bash
# Create repository structure
mkdir -p phase-5
cd phase-5

# Initialize git
git init
git checkout -b main

# Create directory structure
mkdir -p services/{task-service,reminder-service,recurring-service}
mkdir -p components
mkdir -p database
mkdir -p k8s/{staging,production,common}
mkdir -p docs
mkdir -p scripts
mkdir -p history/adrs
mkdir -p .github/workflows

# Create .gitignore
cat > .gitignore << 'EOF'
node_modules/
dist/
.env
.env.local
*.log
.DS_Store
coverage/
.vscode/
.idea/
EOF
```

**Deliverables:**
- [ ] Git repository initialized
- [ ] Directory structure created
- [ ] .gitignore configured
- [ ] Initial commit pushed

#### 3.2.3 Development Environment Configuration (Day 3-4)

```bash
# Create .env.example files
cat > .env.example << 'EOF'
# Database
DATABASE_URL=postgresql://admin:password@localhost:5432/phase5
POSTGRES_USER=admin
POSTGRES_PASSWORD=password
POSTGRES_DB=phase5

# Redis
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=

# Dapr
DAPR_HTTP_PORT=3500
DAPR_GRPC_PORT=50001

# JWT
JWT_SECRET=dev-secret-change-in-production
JWT_ISSUER=https://auth.phase5.io
JWT_AUDIENCE=https://api.phase5.io

# Logging
LOG_LEVEL=debug
LOG_FORMAT=pretty

# Feature Flags
ENABLE_TRACING=false
ENABLE_METRICS=true
EOF

# Copy for local development
cp .env.example .env.local
```

**Validation:**
- [ ] All environment variables documented
- [ ] .env.local configured for local development
- [ ] Secrets management strategy defined

#### 3.2.4 Coding Standards Setup (Day 4-5)

```json
// .eslintrc.json
{
  "env": {
    "node": true,
    "es2022": true,
    "jest": true
  },
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended"
  ],
  "parser": "@typescript-eslint/parser",
  "plugins": ["@typescript-eslint"],
  "rules": {
    "no-console": "warn",
    "prefer-const": "error",
    "no-unused-vars": "error"
  }
}
```

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts"]
}
```

**Deliverables:**
- [ ] ESLint configuration
- [ ] TypeScript configuration
- [ ] Prettier configuration
- [ ] EditorConfig setup

#### 3.2.5 Documentation Framework (Day 5)

```bash
# Create documentation structure
mkdir -p docs/{api,architecture,deployment,operations}

# Create README.md
cat > README.md << 'EOF'
# Phase V: Advanced Cloud-Native Task Management Platform

## Quick Start

```bash
# Clone repository
git clone <repository-url>
cd phase-5

# Install dependencies
npm install

# Start local development
docker-compose up -d

# Run tests
npm test
```

## Documentation

- [Architecture](docs/architecture/README.md)
- [API Reference](docs/api/README.md)
- [Deployment Guide](docs/deployment/README.md)
- [Operations Runbook](docs/operations/README.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines.
EOF
```

**Validation Criteria:**
- [ ] All team members can run `docker-compose up`
- [ ] Development environment is reproducible
- [ ] Documentation is accessible and clear

### 3.3 Phase 0 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Project Repository | GitHub/GitLab | ☐ |
| Directory Structure | `/` | ☐ |
| Environment Config | `.env.local` | ☐ |
| Coding Standards | `.eslintrc.json`, `tsconfig.json` | ☐ |
| README.md | `/README.md` | ☐ |
| CONTRIBUTING.md | `/CONTRIBUTING.md` | ☐ |

### 3.4 Success Conditions

✅ All developers can:
- Clone repository and run `npm install`
- Start local infrastructure with `docker-compose up`
- Run tests with `npm test`
- Access documentation

---

## 4. Phase 1: Core Infrastructure

**Duration:** Weeks 2-3  
**Team:** 3 engineers  
**Goal:** Set up foundational infrastructure components

### 4.1 Objectives

- [ ] Configure Docker Compose for local development
- [ ] Set up Dapr runtime components
- [ ] Initialize PostgreSQL database
- [ ] Configure Redis for caching and pub/sub
- [ ] Create Kubernetes base manifests

### 4.2 Tasks

#### 4.2.1 Docker Compose Setup (Week 2, Day 1-3)

**File:** `docker-compose.yml`

```yaml
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:15-alpine
    container_name: phase5-postgres
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-admin}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-password}
      POSTGRES_DB: ${POSTGRES_DB:-phase5}
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U admin"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Redis Cache & Pub/Sub
  redis:
    image: redis:7-alpine
    container_name: phase5-redis
    command: redis-server --appendonly yes
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Dapr Placement Service
  dapr_placement:
    image: daprio/dapr:1.12
    container_name: phase5-dapr-placement
    command: ["./placement", "-port", "50005"]
    ports:
      - "50005:50005"

  # Dapr Dashboard (optional)
  dapr_dashboard:
    image: daprio/dashboard:latest
    container_name: phase5-dapr-dashboard
    ports:
      - "8080:8080"
    depends_on:
      - dapr_placement

volumes:
  postgres_data:
  redis_data:
```

**Validation:**
```bash
# Start all services
docker-compose up -d

# Check health
docker-compose ps  # All services should be "Up"
docker-compose logs postgres  # Should show "database system is ready"
docker-compose logs redis     # Should show "Ready to accept connections"
```

**Deliverables:**
- [ ] docker-compose.yml created and tested
- [ ] All infrastructure containers start successfully
- [ ] Health checks passing

#### 4.2.2 Dapr Components Configuration (Week 2, Day 4-5)

**File:** `components/pubsub.yaml`

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: pubsub
  namespace: phase5
spec:
  type: pubsub.redis
  version: v1
  metadata:
  - name: redisHost
    value: "localhost:6379"
  - name: consumerID
    value: "{app-id}"
  - name: enableTLS
    value: "false"
```

**File:** `components/state-store.yaml`

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: state-store
  namespace: phase5
spec:
  type: state.postgresql
  version: v1
  metadata:
  - name: connectionString
    value: "host=localhost port=5432 user=admin password=password dbname=phase5 sslmode=disable"
  - name: maxOpenConns
    value: "20"
  - name: maxIdleConns
    value: "5"
```

**Validation:**
```bash
# Initialize Dapr
dapr init

# List components
dapr components

# Verify components are loaded
curl http://localhost:3500/v1.0/components
```

**Deliverables:**
- [ ] Pub/Sub component configured
- [ ] State store component configured
- [ ] Components validated with Dapr

#### 4.2.3 Database Initialization (Week 3, Day 1-2)

**File:** `database/init.sql`

```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create tables (from SP.SPECIFY.md Section 6.1)
-- Tasks, Reminders, Recurring Patterns, Audit Logs, etc.

-- Insert seed data
INSERT INTO user_preferences (user_id, default_reminder_channel)
VALUES ('00000000-0000-0000-0000-000000000000', 'notification');
```

**Validation:**
```bash
# Connect to database
docker-compose exec postgres psql -U admin -d phase5

# Verify tables
\dt

# Verify extensions
\dx

# Test query
SELECT COUNT(*) FROM tasks;
```

**Deliverables:**
- [ ] All tables created
- [ ] Indexes created
- [ ] Seed data inserted
- [ ] Database connection tested

#### 4.2.4 Kubernetes Base Manifests (Week 3, Day 3-4)

**File:** `k8s/common/namespace.yaml`

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: phase5
  labels:
    name: phase5
    environment: development
```

**File:** `k8s/common/dapr-config.yaml`

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: dapr-config
  namespace: phase5
spec:
  tracing:
    samplingRate: "1"
    zipkin:
      endpointAddress: "http://zipkin:9411/api/v2/spans"
  metric:
    enabled: true
  secrets:
    scopes:
      - storeName: kubernetes-secrets
        defaultAccess: allow
```

**Validation:**
```bash
# Apply manifests
kubectl apply -f k8s/common/

# Verify namespace
kubectl get namespaces | grep phase5

# Verify Dapr config
kubectl get configurations.dapr.io -n phase5
```

**Deliverables:**
- [ ] Namespace created
- [ ] Dapr configuration applied
- [ ] Base manifests validated

#### 4.2.5 Service Templates (Week 3, Day 5)

**File:** `scripts/create-service.sh`

```bash
#!/bin/bash

SERVICE_NAME=$1

if [ -z "$SERVICE_NAME" ]; then
    echo "Usage: create-service.sh <service-name>"
    exit 1
fi

# Create service directory
mkdir -p services/$SERVICE_NAME/{src,tests}

# Create package.json
cat > services/$SERVICE_NAME/package.json << 'EOF'
{
  "name": "SERVICE_NAME",
  "version": "1.0.0",
  "main": "dist/index.js",
  "scripts": {
    "start": "node dist/index.js",
    "dev": "ts-node-dev --respawn src/index.ts",
    "build": "tsc",
    "test": "jest",
    "lint": "eslint src/"
  }
}
EOF

# Replace SERVICE_NAME
sed -i "s/SERVICE_NAME/$SERVICE_NAME/g" services/$SERVICE_NAME/package.json

echo "Service $SERVICE_NAME created successfully"
```

**Deliverables:**
- [ ] Service creation script
- [ ] Base service template
- [ ] Dockerfile template

### 4.3 Phase 1 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Docker Compose | `docker-compose.yml` | ☐ |
| Dapr Pub/Sub | `components/pubsub.yaml` | ☐ |
| Dapr State Store | `components/state-store.yaml` | ☐ |
| Database Schema | `database/init.sql` | ☐ |
| K8s Namespace | `k8s/common/namespace.yaml` | ☐ |
| Service Template | `scripts/create-service.sh` | ☐ |

### 4.4 Success Conditions

✅ Infrastructure is ready when:
- `docker-compose up` starts all services
- Dapr components are loaded
- Database tables exist
- K8s namespace is created
- Service template generates working boilerplate

---

## 5. Phase 2: Task Service Development

**Duration:** Weeks 4-6  
**Team:** 3 engineers  
**Goal:** Build complete Task Service with CRUD operations

### 5.1 Objectives

- [ ] Implement Task Service core functionality
- [ ] Create REST API endpoints
- [ ] Integrate with Dapr state store
- [ ] Implement event publishing
- [ ] Add authentication and authorization
- [ ] Write comprehensive tests

### 5.2 Tasks

#### 5.2.1 Service Skeleton (Week 4, Day 1-2)

```bash
# Create service
./scripts/create-service.sh task-service

# Install dependencies
cd services/task-service
npm install express @dapr/dapr uuid zod winston
npm install -D typescript @types/node @types/express jest ts-jest
```

**File:** `services/task-service/src/index.ts`

```typescript
import express from 'express';
import { DaprClient } from '@dapr/dapr';
import { logger } from './utils/logger';
import { taskRoutes } from './routes/tasks';

const app = express();
const port = process.env.PORT || 3001;
const daprHost = process.env.DAPR_HTTP_HOST || '127.0.0.1';
const daprPort = process.env.DAPR_HTTP_PORT || '3500';

// Initialize Dapr client
const daprClient = new DaprClient(daprHost, daprPort);

// Middleware
app.use(express.json());
app.use(logger.middleware());

// Health endpoints
app.get('/healthz', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('/readyz', async (req, res) => {
  try {
    await daprClient.health.getIsHealthy();
    res.json({ status: 'ready', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(503).json({ status: 'not ready', error: error.message });
  }
});

// Routes
app.use('/api/v1/tasks', taskRoutes);

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error({ error: err.message, stack: err.stack });
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
});

// Start server
app.listen(port, () => {
  logger.info(`Task Service listening on port ${port}`);
});

export { app, daprClient };
```

**Validation:**
```bash
# Start service with Dapr
dapr run --app-id task-service --app-port 3001 --dapr-http-port 3501 npm run dev

# Test health endpoint
curl http://localhost:3001/healthz
```

**Deliverables:**
- [ ] Service skeleton created
- [ ] Health endpoints working
- [ ] Dapr client initialized

#### 5.2.2 Task Repository Layer (Week 4, Day 3-5)

**File:** `services/task-service/src/repositories/task.repository.ts`

```typescript
import { DaprClient } from '@dapr/dapr';
import { Task, CreateTaskDTO, UpdateTaskDTO, TaskFilters } from '../types';
import { generateUUID } from '../utils/uuid';

export class TaskRepository {
  private readonly STATE_STORE_NAME = 'state-store';
  private readonly TABLE_NAME = 'tasks';

  constructor(private daprClient: DaprClient) {}

  async findById(id: string): Promise<Task | null> {
    const query = `SELECT * FROM ${this.TABLE_NAME} WHERE id = $1 AND deleted_at IS NULL`;
    const result = await this.daprClient.state.query(this.STATE_STORE_NAME, [
      {
        sql: { query, params: [id] }
      }
    ]);
    return result.results[0] || null;
  }

  async findByUserId(userId: string, filters: TaskFilters): Promise<Task[]> {
    // Implementation from SP.SPECIFY.md
  }

  async create(dto: CreateTaskDTO): Promise<Task> {
    const task: Task = {
      id: generateUUID(),
      title: dto.title,
      description: dto.description || null,
      priority: dto.priority || 0,
      status: 'pending',
      dueDate: dto.dueDate || null,
      tags: dto.tags || [],
      metadata: dto.metadata || {},
      userId: dto.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const query = `
      INSERT INTO ${this.TABLE_NAME} 
      (id, title, description, priority, status, due_date, tags, metadata, user_id, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;

    const values = [
      task.id, task.title, task.description, task.priority, task.status,
      task.dueDate, task.tags, task.metadata, task.userId, task.createdAt, task.updatedAt
    ];

    await this.daprClient.state.execute(this.STATE_STORE_NAME, {
      operation: 'transaction',
      requests: [{ operation: 'upsert', key: task.id, value: task }]
    });

    return task;
  }

  async update(id: string, updates: UpdateTaskDTO): Promise<Task | null> {
    // Implementation
  }

  async delete(id: string): Promise<void> {
    // Implementation
  }
}
```

**Deliverables:**
- [ ] TaskRepository class implemented
- [ ] All CRUD methods working
- [ ] Unit tests for repository

#### 5.2.3 API Routes Implementation (Week 5, Day 1-3)

**File:** `services/task-service/src/routes/tasks.ts`

```typescript
import { Router, Request, Response } from 'express';
import { TaskRepository } from '../repositories/task.repository';
import { TaskEventPublisher } from '../events/task.event.publisher';
import { authenticate } from '../middleware/auth';
import { validateTask, validateUpdateTask } from '../validators/task.validator';
import { CreateTaskDTO, UpdateTaskDTO } from '../types';

const router = Router();

export function taskRoutes(repository: TaskRepository, eventPublisher: TaskEventPublisher) {
  
  // POST /tasks - Create task
  router.post('/', authenticate, validateTask, async (req: Request, res: Response) => {
    try {
      const dto: CreateTaskDTO = req.body;
      dto.userId = req.user.id;

      const task = await repository.create(dto);

      // Publish event
      await eventPublisher.publishTaskCreated(task);

      res.status(201).json(task);
    } catch (error) {
      res.status(500).json({ error: { code: 'CREATE_FAILED', message: error.message } });
    }
  });

  // GET /tasks - List tasks
  router.get('/', authenticate, async (req: Request, res: Response) => {
    try {
      const filters = {
        status: req.query.status as string,
        priority: req.query.priority ? parseInt(req.query.priority as string) : undefined,
        tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
        sort: req.query.sort as string || 'created_at',
        order: req.query.order as 'asc' | 'desc' || 'desc',
        limit: Math.min(parseInt(req.query.limit as string) || 20, 100),
        offset: parseInt(req.query.offset as string) || 0
      };

      const tasks = await repository.findByUserId(req.user.id, filters);
      const total = await repository.countByUserId(req.user.id, filters);

      res.json({ tasks, total, limit: filters.limit, offset: filters.offset });
    } catch (error) {
      res.status(500).json({ error: { code: 'LIST_FAILED', message: error.message } });
    }
  });

  // GET /tasks/:id - Get task
  router.get('/:id', authenticate, async (req: Request, res: Response) => {
    try {
      const task = await repository.findById(req.params.id);
      
      if (!task) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Task not found' } });
      }

      // Check ownership
      if (task.userId !== req.user.id) {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied' } });
      }

      res.json(task);
    } catch (error) {
      res.status(500).json({ error: { code: 'GET_FAILED', message: error.message } });
    }
  });

  // PUT /tasks/:id - Update task
  router.put('/:id', authenticate, validateUpdateTask, async (req: Request, res: Response) => {
    try {
      const updates: UpdateTaskDTO = req.body;
      const task = await repository.update(req.params.id, updates);

      if (!task) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Task not found' } });
      }

      // Publish event
      await eventPublisher.publishTaskUpdated(task, updates);

      res.json(task);
    } catch (error) {
      res.status(500).json({ error: { code: 'UPDATE_FAILED', message: error.message } });
    }
  });

  // DELETE /tasks/:id - Delete task
  router.delete('/:id', authenticate, async (req: Request, res: Response) => {
    try {
      await repository.delete(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: { code: 'DELETE_FAILED', message: error.message } });
    }
  });

  // POST /tasks/:id/complete - Mark complete
  router.post('/:id/complete', authenticate, async (req: Request, res: Response) => {
    try {
      const task = await repository.complete(req.params.id);
      
      if (!task) {
        return res.status(404).json({ error: { code: 'NOT_FOUND' } });
      }

      await eventPublisher.publishTaskCompleted(task);

      res.json(task);
    } catch (error) {
      res.status(500).json({ error: { code: 'COMPLETE_FAILED', message: error.message } });
    }
  });

  return router;
}
```

**Deliverables:**
- [ ] All API endpoints implemented
- [ ] Request validation working
- [ ] Authentication integrated
- [ ] Error handling consistent

#### 5.2.4 Event Publishing (Week 5, Day 4-5)

**File:** `services/task-service/src/events/task.event.publisher.ts`

```typescript
import { DaprClient } from '@dapr/dapr';
import { Task, TaskUpdatedChanges } from '../types';
import { CloudEvent } from '../types/events';
import { generateUUID } from '../utils/uuid';

export class TaskEventPublisher {
  private readonly PUBSUB_NAME = 'pubsub';
  private readonly TOPIC = 'task-events';

  constructor(private daprClient: DaprClient) {}

  async publishTaskCreated(task: Task): Promise<void> {
    const event: CloudEvent = {
      specversion: '1.0',
      id: generateUUID(),
      source: 'task-service',
      type: 'task.created',
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data: {
        task_id: task.id,
        title: task.title,
        priority: task.priority,
        status: task.status,
        due_date: task.dueDate,
        tags: task.tags,
        user_id: task.userId,
        metadata: task.metadata
      }
    };

    await this.daprClient.pubsub.publish(this.PUBSUB_NAME, this.TOPIC, event);
  }

  async publishTaskUpdated(task: Task, changes: TaskUpdatedChanges): Promise<void> {
    const event: CloudEvent = {
      specversion: '1.0',
      id: generateUUID(),
      source: 'task-service',
      type: 'task.updated',
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data: {
        task_id: task.id,
        changes: changes,
        updated_at: task.updatedAt,
        user_id: task.userId
      }
    };

    await this.daprClient.pubsub.publish(this.PUBSUB_NAME, this.TOPIC, event);
  }

  async publishTaskDeleted(task: Task): Promise<void> {
    // Implementation
  }

  async publishTaskCompleted(task: Task): Promise<void> {
    // Implementation
  }

  async publishTaskPriorityChanged(task: Task, oldPriority: number): Promise<void> {
    // Implementation
  }
}
```

**Deliverables:**
- [ ] Event publisher class implemented
- [ ] All event types supported
- [ ] CloudEvents 1.0 compliant

#### 5.2.5 Authentication Middleware (Week 6, Day 1-2)

**File:** `services/task-service/src/middleware/auth.ts`

```typescript
import { Request, Response, NextFunction } from 'express';
import { jwtVerify, createRemoteJWKSet } from 'jose';

const JWKS = createRemoteJWKSet(new URL('https://auth.phase5.io/.well-known/jwks.json'));

export interface User {
  id: string;
  email: string;
  roles: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing authorization header' } });
    return;
  }

  const token = authHeader.substring(7);

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
      algorithms: ['RS256']
    });

    req.user = {
      id: payload.sub as string,
      email: payload.email as string,
      roles: (payload.roles as string[]) || []
    };

    next();
  } catch (error) {
    res.status(401).json({ error: { code: 'INVALID_TOKEN', message: error.message } });
  }
}
```

**Deliverables:**
- [ ] JWT validation working
- [ ] User context attached to requests
- [ ] Error responses consistent

#### 5.2.6 Testing (Week 6, Day 3-5)

**File:** `services/task-service/tests/tasks.test.ts`

```typescript
import request from 'supertest';
import { app } from '../src/index';

describe('Task API', () => {
  describe('POST /api/v1/tasks', () => {
    it('should create a new task', async () => {
      const taskData = {
        title: 'Test Task',
        description: 'Test Description',
        priority: 1
      };

      const response = await request(app)
        .post('/api/v1/tasks')
        .set('Authorization', 'Bearer valid-token')
        .send(taskData)
        .expect(201);

      expect(response.body).toMatchObject({
        title: taskData.title,
        status: 'pending'
      });
    });

    it('should reject invalid task data', async () => {
      const response = await request(app)
        .post('/api/v1/tasks')
        .set('Authorization', 'Bearer valid-token')
        .send({ title: '' })
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/v1/tasks', () => {
    it('should list user tasks', async () => {
      const response = await request(app)
        .get('/api/v1/tasks')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body).toHaveProperty('tasks');
      expect(response.body).toHaveProperty('total');
    });
  });
});
```

**Test Coverage Requirements:**
- [ ] Unit tests: >80% coverage
- [ ] Integration tests: All endpoints
- [ ] E2E tests: Critical user journeys

### 5.3 Phase 2 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Task Service | `services/task-service/` | ☐ |
| API Endpoints | 8 endpoints | ☐ |
| Event Publisher | `src/events/` | ☐ |
| Auth Middleware | `src/middleware/auth.ts` | ☐ |
| Unit Tests | `tests/` | ☐ |
| API Documentation | `docs/api/tasks.md` | ☐ |

### 5.4 Success Conditions

✅ Task Service is complete when:
- All 8 API endpoints functional
- Authentication working
- Events published correctly
- Test coverage >80%
- Can create, read, update, delete tasks

---

## 6. Phase 3: Reminder Service Development

**Duration:** Weeks 7-8  
**Team:** 2 engineers  
**Goal:** Build Reminder Service with scheduling and notifications

### 6.1 Objectives

- [ ] Implement Reminder Service core functionality
- [ ] Create reminder scheduling algorithm
- [ ] Integrate with Task Service events
- [ ] Implement notification dispatch
- [ ] Write tests

### 6.2 Development Sequence

*(Similar structure to Phase 2, adapted for Reminder Service)*

#### 6.2.1 Service Skeleton
#### 6.2.2 Reminder Repository
#### 6.2.3 Scheduling Algorithm
#### 6.2.4 Event Subscription
#### 6.2.5 Notification Dispatch
#### 6.2.6 Testing

### 6.3 Phase 3 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Reminder Service | `services/reminder-service/` | ☐ |
| Scheduling Algorithm | `src/schedulers/` | ☐ |
| Event Subscriptions | `src/subscribers/` | ☐ |
| Notification System | `src/notifications/` | ☐ |
| Tests | `tests/` | ☐ |

### 6.4 Success Conditions

✅ Reminder Service is complete when:
- Reminders can be created and scheduled
- Task events trigger reminder creation
- Notifications are dispatched on time
- Test coverage >80%

---

## 7. Phase 4: Recurring Service Development

**Duration:** Weeks 9-10  
**Team:** 2 engineers  
**Goal:** Build Recurring Service with pattern management and instance generation

### 7.1 Objectives

- [ ] Implement recurring pattern management
- [ ] Create instance generation engine
- [ ] Implement iCal RFC 5545 recurrence rules
- [ ] Handle exceptions and modifications
- [ ] Write tests

### 7.2 Development Sequence

*(Similar structure, adapted for Recurring Service)*

### 7.3 Phase 4 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Recurring Service | `services/recurring-service/` | ☐ |
| Pattern Engine | `src/engines/pattern.engine.ts` | ☐ |
| Instance Generator | `src/engines/instance.engine.ts` | ☐ |
| Exception Handler | `src/handlers/exception.handler.ts` | ☐ |
| Tests | `tests/` | ☐ |

### 7.4 Success Conditions

✅ Recurring Service is complete when:
- Patterns can be created with all recurrence types
- Instances are generated correctly
- Exceptions are handled properly
- Test coverage >80%

---

## 8. Phase 5: Event Integration & Messaging

**Duration:** Weeks 11-12  
**Team:** 3 engineers  
**Goal:** Integrate all services through event-driven messaging

### 8.1 Objectives

- [ ] Configure event subscriptions
- [ ] Implement event handlers
- [ ] Test event flows end-to-end
- [ ] Set up dead letter queue
- [ ] Implement retry mechanisms

### 8.2 Tasks

#### 8.2.1 Subscription Configuration

**File:** `components/subscriptions.yaml`

```yaml
# Reminder Service subscribes to Task events
apiVersion: dapr.io/v1alpha1
kind: Subscription
metadata:
  name: reminder-task-subscription
  namespace: phase5
spec:
  topic: task-events
  route: /events/tasks
  pubsubname: pubsub
  scopes:
    - reminder-service
```

#### 8.2.2 Event Handler Implementation

#### 8.2.3 End-to-End Event Testing

#### 8.2.4 DLQ Setup

#### 8.2.5 Retry Policy Configuration

### 8.3 Phase 5 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Event Subscriptions | `components/subscriptions.yaml` | ☐ |
| Event Handlers | All services | ☐ |
| DLQ Configuration | `components/dlq.yaml` | ☐ |
| Event Flow Tests | `tests/e2e/events/` | ☐ |

### 8.4 Success Conditions

✅ Event integration is complete when:
- All services publish and consume events
- Event flows work end-to-end
- Failed events go to DLQ
- Retry mechanisms working

---

## 9. Phase 6: Advanced Features

**Duration:** Weeks 13-15  
**Team:** 3 engineers  
**Goal:** Implement search, filtering, sorting, and real-time sync

### 9.1 Objectives

- [ ] Implement full-text search
- [ ] Create advanced filtering system
- [ ] Add multi-field sorting
- [ ] Set up WebSocket real-time sync
- [ ] Optimize performance

### 9.2 Development Sequence

1. **Week 13:** Search & Filtering
2. **Week 14:** Sorting & Pagination
3. **Week 15:** Real-time Sync

### 9.3 Phase 6 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Search Engine | `services/task-service/src/search/` | ☐ |
| Filter System | `services/task-service/src/filters/` | ☐ |
| WebSocket Server | `services/sync-service/` | ☐ |
| Performance Tests | `tests/performance/` | ☐ |

### 9.4 Success Conditions

✅ Advanced features complete when:
- Full-text search returns relevant results
- Filtering works with all parameters
- Real-time updates propagate instantly
- Performance meets requirements

---

## 10. Phase 7: Testing & Quality Assurance

**Duration:** Weeks 16-17  
**Team:** 4 engineers  
**Goal:** Comprehensive testing across all layers

### 10.1 Testing Strategy

#### 10.1.1 Unit Tests

```bash
# Run unit tests
npm run test:unit

# Coverage report
npm run test:coverage
```

**Requirements:**
- >80% code coverage
- All critical paths tested
- Mock external dependencies

#### 10.1.2 Integration Tests

```bash
# Start test infrastructure
docker-compose -f docker-compose.test.yml up -d

# Run integration tests
npm run test:integration
```

**Requirements:**
- All API endpoints tested
- Database interactions verified
- Event flows tested

#### 10.1.3 End-to-End Tests

```bash
# Run E2E tests
npm run test:e2e
```

**Test Scenarios:**
1. Create task → Reminder scheduled → Task completed → Reminder cancelled
2. Create recurring pattern → Instances generated → Task completed
3. Search tasks → Filter results → Sort results

#### 10.1.4 Load Tests

```bash
# Run load tests with k6
k6 run tests/load/task-service.js
```

**Performance Targets:**
- P95 latency < 500ms
- Error rate < 0.1%
- Throughput > 1000 req/s

#### 10.1.5 Failure Simulation

```bash
# Chaos engineering tests
npm run test:chaos
```

**Scenarios:**
- Database failure
- Redis failure
- Service crash
- Network partition

### 10.2 Phase 7 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Unit Tests | All services | ☐ |
| Integration Tests | `tests/integration/` | ☐ |
| E2E Tests | `tests/e2e/` | ☐ |
| Load Tests | `tests/load/` | ☐ |
| Test Reports | `reports/` | ☐ |

### 10.3 Success Conditions

✅ Testing complete when:
- All test types passing
- Coverage >80%
- Performance targets met
- Failure scenarios handled

---

## 11. Phase 8: Local Kubernetes Deployment

**Duration:** Week 18  
**Team:** 2 engineers  
**Goal:** Deploy complete platform to local Kubernetes

### 11.1 Objectives

- [ ] Set up local Kubernetes cluster
- [ ] Deploy all services
- [ ] Configure Dapr runtime
- [ ] Verify all components working
- [ ] Document deployment process

### 11.2 Tasks

#### 11.2.1 Local Kubernetes Setup

```bash
# Using Kind (Kubernetes in Docker)
kind create cluster --name phase5-local

# Or using Minikube
minikube start --cpus=4 --memory=8192

# Verify cluster
kubectl cluster-info
```

#### 11.2.2 Install Dapr

```bash
# Install Dapr on cluster
dapr init -k

# Verify Dapr pods
kubectl get pods -n dapr-system
```

#### 11.2.3 Deploy Infrastructure

```bash
# Deploy namespace
kubectl apply -f k8s/common/

# Deploy Dapr components
kubectl apply -f k8s/common/components/

# Deploy ConfigMaps and Secrets
kubectl apply -f k8s/common/config/
```

#### 11.2.4 Deploy Services

```bash
# Deploy Task Service
kubectl apply -f k8s/staging/task-service/

# Deploy Reminder Service
kubectl apply -f k8s/staging/reminder-service/

# Deploy Recurring Service
kubectl apply -f k8s/staging/recurring-service/

# Verify deployments
kubectl get deployments -n phase5
```

#### 11.2.5 Verification

```bash
# Check pod status
kubectl get pods -n phase5

# Check service endpoints
kubectl get services -n phase5

# Test health endpoints
kubectl port-forward svc/task-service 3001:80 -n phase5
curl http://localhost:3001/healthz

# Check Dapr sidecars
kubectl get pods -n phase5 -o jsonpath='{.items[*].spec.containers[*].name}'
```

### 11.3 Phase 8 Deliverables

| Item | Location | Status |
|------|----------|--------|
| K8s Manifests | `k8s/staging/` | ☐ |
| Deployment Scripts | `scripts/deploy-local.sh` | ☐ |
| Verification Checklist | `docs/deployment/local-verification.md` | ☐ |
| Troubleshooting Guide | `docs/deployment/troubleshooting.md` | ☐ |

### 11.4 Success Conditions

✅ Local K8s deployment successful when:
- All pods running and healthy
- All services accessible
- Dapr sidecars injected
- Events flowing between services
- Health checks passing

---

## 12. Phase 9: Production Cloud Deployment

**Duration:** Weeks 19-20  
**Team:** 3 engineers  
**Goal:** Deploy platform to production cloud environment

### 12.1 Objectives

- [ ] Provision cloud Kubernetes cluster
- [ ] Configure managed services (DB, Redis)
- [ ] Set up secrets management
- [ ] Deploy with CI/CD pipeline
- [ ] Configure autoscaling
- [ ] Implement rollback procedures

### 12.2 Tasks

#### 12.2.1 Cluster Provisioning (Week 19, Day 1-3)

**AWS EKS Example:**

```bash
# Install eksctl
curl --silent --location "https://github.com/weaveworks/eksctl/releases/latest/download/eksctl_$(uname -s)_amd64.tar.gz" | tar xz -C /tmp

# Create cluster
eksctl create cluster \
  --name phase5-production \
  --region us-east-1 \
  --version 1.29 \
  --nodegroup-name standard-workers \
  --node-type t3.medium \
  --nodes 3 \
  --nodes-min 2 \
  --nodes-max 5

# Update kubeconfig
aws eks update-kubeconfig --name phase5-production --region us-east-1
```

#### 12.2.2 Managed Services Setup (Week 19, Day 4-5)

**RDS PostgreSQL:**

```bash
# Create RDS instance
aws rds create-db-instance \
  --db-instance-identifier phase5-prod-db \
  --db-instance-class db.t3.medium \
  --engine postgres \
  --engine-version 15 \
  --master-username admin \
  --master-user-password ${DB_PASSWORD} \
  --allocated-storage 100 \
  --storage-type gp3 \
  --multi-az \
  --backup-retention-period 7
```

**ElastiCache Redis:**

```bash
# Create Redis cluster
aws elasticache create-cache-cluster \
  --cache-cluster-id phase5-prod-redis \
  --engine redis \
  --engine-version 7.0 \
  --cache-node-type cache.t3.medium \
  --num-cache-nodes 2
```

#### 12.2.3 Secrets Management (Week 20, Day 1)

```bash
# Create Kubernetes secrets
kubectl create secret generic phase5-secrets \
  --from-literal=DATABASE_URL="${DATABASE_URL}" \
  --from-literal=REDIS_URL="${REDIS_URL}" \
  --from-literal=JWT_SECRET="${JWT_SECRET}" \
  -n phase5-production
```

#### 12.2.4 CI/CD Pipeline Deployment (Week 20, Day 2-3)

```yaml
# Trigger production deployment
# .github/workflows/ci-cd.yml will:
# 1. Build and test
# 2. Push images to ECR
# 3. Apply K8s manifests
# 4. Wait for rollout
# 5. Run health checks
```

#### 12.2.5 Autoscaling Configuration (Week 20, Day 4)

```bash
# Apply HPA
kubectl apply -f k8s/production/hpa/

# Verify HPA
kubectl get hpa -n phase5-production
```

#### 12.2.6 Rollback Procedure (Week 20, Day 5)

```bash
# Rollback deployment
kubectl rollout undo deployment/task-service -n phase5-production

# Verify rollback
kubectl rollout status deployment/task-service -n phase5-production

# Check previous revision
kubectl rollout history deployment/task-service -n phase5-production
```

### 12.3 Phase 9 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Production K8s Cluster | AWS EKS / Azure AKS / GCP GKE | ☐ |
| Managed Database | RDS / Azure SQL / Cloud SQL | ☐ |
| Managed Redis | ElastiCache / Azure Cache | ☐ |
| CI/CD Pipeline | GitHub Actions | ☐ |
| Rollback Runbook | `docs/operations/rollback.md` | ☐ |

### 12.4 Success Conditions

✅ Production deployment successful when:
- Cluster provisioned and configured
- All services deployed and healthy
- Managed services connected
- Autoscaling working
- Rollback tested and working
- Monitoring active

---

## 13. Phase 10: Monitoring & Operations

**Duration:** Weeks 21-22  
**Team:** 2 engineers  
**Goal:** Set up comprehensive monitoring, logging, and alerting

### 13.1 Objectives

- [ ] Deploy Prometheus and Grafana
- [ ] Configure logging pipeline
- [ ] Set up alerting rules
- [ ] Create operational dashboards
- [ ] Document runbooks

### 13.2 Tasks

#### 13.2.1 Monitoring Stack Deployment

```bash
# Install Prometheus Operator
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install monitoring prometheus-community/kube-prometheus-stack -n monitoring

# Access Grafana
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
```

#### 13.2.2 Logging Pipeline

```bash
# Install Fluent Bit
helm install fluent-bit fluent/fluent-bit -n logging

# Configure Elasticsearch
helm install elasticsearch elastic/elasticsearch -n logging
```

#### 13.2.3 Alert Configuration

```yaml
# alerting-rules.yaml
groups:
- name: phase5-alerts
  rules:
  - alert: HighErrorRate
    expr: rate(http_requests_total{status_code=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.05
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: High error rate detected
      description: Error rate is {{ $value | humanizePercentage }}
```

#### 13.2.4 Dashboard Creation

Create Grafana dashboards for:
- Service health overview
- Request latency
- Error rates
- Resource utilization
- Event processing

#### 13.2.5 Runbook Documentation

Create runbooks for:
- Common incidents
- Scaling procedures
- Backup and restore
- Emergency rollback

### 13.3 Phase 10 Deliverables

| Item | Location | Status |
|------|----------|--------|
| Prometheus Stack | `k8s/monitoring/` | ☐ |
| Logging Pipeline | `k8s/logging/` | ☐ |
| Alert Rules | `k8s/monitoring/alerts/` | ☐ |
| Grafana Dashboards | Grafana UI | ☐ |
| Operations Runbooks | `docs/operations/` | ☐ |

### 13.4 Success Conditions

✅ Monitoring complete when:
- All metrics collected
- Dashboards created
- Alerts configured and tested
- Runbooks documented
- On-call procedures defined

---

## 14. Testing Strategy

### 14.1 Test Pyramid

```
        /\
       /  \      E2E Tests (10%)
      /----\     - Critical user journeys
     /      \    - Full workflow validation
    /--------\
   /          \   Integration Tests (30%)
  /------------\  - API endpoint tests
 /              \ - Database integration
/----------------\
                  \  Unit Tests (60%)
                   \ - Function-level tests
                    \ - Component tests
```

### 14.2 Test Execution Order

```bash
# 1. Unit tests (fastest)
npm run test:unit

# 2. Integration tests (medium)
npm run test:integration

# 3. E2E tests (slowest)
npm run test:e2e

# 4. Load tests (on demand)
npm run test:load

# 5. Chaos tests (on demand)
npm run test:chaos
```

### 14.3 Test Validation Criteria

| Test Type | Pass Criteria | Coverage |
|-----------|---------------|----------|
| Unit | All tests pass | >80% |
| Integration | All endpoints work | 100% endpoints |
| E2E | All journeys complete | 100% critical paths |
| Load | P95 < 500ms | N/A |
| Chaos | System recovers | N/A |

---

## 15. Optimization Roadmap

### 15.1 Phase 1: Initial Optimization (Week 8)

- [ ] Database query optimization
- [ ] Connection pooling configuration
- [ ] Basic caching implementation

### 15.2 Phase 2: Performance Tuning (Week 15)

- [ ] Query execution plan analysis
- [ ] Index optimization
- [ ] Cache hit rate improvement

### 15.3 Phase 3: Advanced Optimization (Week 22)

- [ ] Async processing implementation
- [ ] Batch operation optimization
- [ ] Resource utilization tuning

### 15.4 Optimization Metrics

| Metric | Baseline | Target | Current |
|--------|----------|--------|---------|
| P95 Latency | - | <500ms | - |
| Cache Hit Rate | - | >90% | - |
| DB Connection Pool | - | <80% used | - |
| Error Rate | - | <0.1% | - |

---

## 16. Risk Management

### 16.1 Technical Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Dapr compatibility issues | Medium | High | Test early, have fallback |
| Database performance | Medium | High | Index optimization, caching |
| Event ordering issues | Low | High | Idempotent handlers |
| Kubernetes complexity | High | Medium | Training, documentation |

### 16.2 Operational Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Service outage | Low | Critical | Multi-AZ deployment |
| Data loss | Low | Critical | Backups, replication |
| Security breach | Low | Critical | Security scanning, RBAC |
| Team knowledge gap | Medium | Medium | Documentation, training |

### 16.3 Mitigation Checklist

- [ ] All risks documented
- [ ] Mitigation strategies defined
- [ ] Contingency plans ready
- [ ] Team trained on procedures

---

## 17. Timeline & Milestones

### 17.1 Gantt Chart Overview

```
Week:  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22
       |--|--|--|--|--|--|--|--|--|--|--|--|--|--|--|--|--|--|--|--|--|--|
P0:    [==]
P1:       [====]
P2:          [======]
P3:                [====]
P4:                   [====]
P5:                      [====]
P6:                         [======]
P7:                                [====]
P8:                                   [==]
P9:                                     [====]
P10:                                         [====]
```

### 17.2 Key Milestones

| Milestone | Week | Deliverable |
|-----------|------|-------------|
| M1: Foundation Complete | 1 | Environment ready |
| M2: Infrastructure Ready | 3 | Docker Compose + Dapr |
| M3: Task Service Done | 6 | All endpoints working |
| M4: All Services Built | 10 | Task + Reminder + Recurring |
| M5: Events Integrated | 12 | Event flows working |
| M6: Advanced Features | 15 | Search + Filter + Sync |
| M7: Testing Complete | 17 | All tests passing |
| M8: Local K8s Deploy | 18 | Running on Kind |
| M9: Production Deploy | 20 | Running on cloud K8s |
| M10: Operations Ready | 22 | Monitoring + Alerting |

### 17.3 Go/No-Go Decision Points

**Before Phase 2:** Infrastructure must be stable
**Before Phase 5:** All services must have unit tests
**Before Phase 8:** All integration tests must pass
**Before Phase 9:** Load tests must meet targets
**Before Production:** Security scan must be clean

---

## Appendix A: Checklist Summary

### Phase Completion Checklists

#### Phase 0 Checklist
- [ ] Development environment set up
- [ ] Repository initialized
- [ ] Documentation framework created
- [ ] Team can run local development

#### Phase 1 Checklist
- [ ] Docker Compose working
- [ ] Dapr components configured
- [ ] Database initialized
- [ ] K8s base manifests ready

#### Phase 2-4 Checklists
- [ ] Service implemented
- [ ] API endpoints working
- [ ] Tests passing (>80% coverage)
- [ ] Documentation updated

#### Phase 5 Checklist
- [ ] Events flowing between services
- [ ] DLQ configured
- [ ] Retry mechanisms working

#### Phase 6 Checklist
- [ ] Search working
- [ ] Filtering working
- [ ] Real-time sync working

#### Phase 7 Checklist
- [ ] All test types passing
- [ ] Performance targets met
- [ ] Security scan clean

#### Phase 8 Checklist
- [ ] Local K8s cluster running
- [ ] All services deployed
- [ ] Health checks passing

#### Phase 9 Checklist
- [ ] Production cluster provisioned
- [ ] Managed services connected
- [ ] CI/CD pipeline working
- [ ] Rollback tested

#### Phase 10 Checklist
- [ ] Monitoring deployed
- [ ] Alerts configured
- [ ] Runbooks documented
- [ ] On-call procedures defined

---

## Appendix B: Command Reference

### Common Commands

```bash
# Local Development
docker-compose up -d
dapr run --app-id task-service --app-port 3001 npm run dev

# Testing
npm run test:unit
npm run test:integration
npm run test:e2e

# Kubernetes
kubectl apply -f k8s/staging/
kubectl get pods -n phase5
kubectl logs -l app=task-service -n phase5

# Production
kubectl rollout status deployment/task-service -n phase5-production
kubectl rollout undo deployment/task-service -n phase5-production
```

---

**END OF IMPLEMENTATION PLAN**

*This plan provides a complete, sequential roadmap for building the Phase V platform. Follow each phase in order, completing all validation criteria before proceeding to the next phase.*

*Last Updated: February 19, 2026*


---

## 19. Part C: Cloud Deployment Execution Plan

### 19.1 Overview

This execution plan provides actionable steps to deploy Phase V platform on cloud infrastructure (DigitalOcean DOKS, Google GKE, or Azure AKS) with full Dapr integration, Kafka messaging, CI/CD automation, and comprehensive monitoring.

**Estimated Duration:** 4-6 hours for initial setup  
**Team Required:** 2-3 engineers  
**Prerequisites:** Cloud account, GitHub account, Domain configured

---

### Phase 1: Cloud Infrastructure Setup (Tasks 1-10)

#### Task 1: Cloud Provider Selection and Account Setup

**Objective:** Choose cloud provider and set up account  
**Duration:** 30 minutes  
**Owner:** DevOps Lead

**Steps:**

1.1 Select cloud provider based on requirements:
```yaml
Option A - DigitalOcean (Recommended):
  - Cost: $120/month (3 nodes s-2vcpu-4gb)
  - Simplicity: Easy setup
  - Best for: Startups, small-medium teams

Option B - Google Cloud:
  - Cost: $150/month (3 nodes e2-standard-2)
  - Features: Advanced monitoring, auto-scaling
  - Best for: Enterprise, data-intensive apps

Option C - Azure:
  - Cost: $140/month (3 nodes Standard_B2s)
  - Integration: Microsoft ecosystem
  - Best for: Enterprise with Azure services
```

1.2 Create cloud account:
```bash
# DigitalOcean
# Visit: https://cloud.digitalocean.com/registrations/new
# Add payment method
# Verify email

# Google Cloud
# Visit: https://console.cloud.google.com/freetrial
# Create project: phase5-production
# Enable billing

# Azure
# Visit: https://azure.microsoft.com/en-us/free/
# Create subscription
# Create resource group: phase5-rg
```

1.3 Install cloud CLI:
```bash
# DigitalOcean - doctl
curl -sL https://github.com/digitalocean/doctl/releases/download/v1.103.0/doctl-1.103.0-linux-amd64.tar.gz | tar -xz
sudo mv doctl /usr/local/bin
doctl auth init  # Enter API token from cloud dashboard

# Google Cloud - gcloud
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
gcloud auth login
gcloud config set project phase5-production

# Azure - az
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash
az login
az account set --subscription "Your Subscription"
```

**Verification:**
```bash
doctl account get
# OR
gcloud config get-value project
# OR
az account show
```

---

#### Task 2: Create Kubernetes Cluster

**Objective:** Provision managed Kubernetes cluster  
**Duration:** 20 minutes  
**Owner:** DevOps Engineer

**Steps:**

2.1 Create cluster (choose one):
```bash
# DigitalOcean DOKS
doctl kubernetes cluster create phase5-production \
  --region nyc1 \
  --version 1.28.2-do.0 \
  --count 3 \
  --size s-2vcpu-4gb \
  --auto-upgrade \
  --monitoring \
  --ha

# Expected output:
# Cluster phase5-production is being provisioned

# Google Cloud GKE
gcloud container clusters create phase5-production \
  --zone us-central1-a \
  --num-nodes 3 \
  --machine-type e2-standard-2 \
  --enable-autoupgrade \
  --enable-autoscaling \
  --min-nodes 3 \
  --max-nodes 10

# Expected output:
# Cluster is being created

# Azure AKS
az aks create \
  --resource-group phase5-rg \
  --name phase5-production \
  --node-count 3 \
  --node-vm-size Standard_B2s \
  --enable-managed-identity \
  --enable-cluster-autoscaler \
  --min-count 3 \
  --max-count 10

# Expected output:
# Deployment is in progress
```

2.2 Configure kubectl:
```bash
# DigitalOcean
doctl kubernetes cluster kubeconfig save phase5-production

# Google Cloud
gcloud container clusters get-credentials phase5-production --zone us-central1-a

# Azure
az aks get-credentials --resource-group phase5-rg --name phase5-production
```

2.3 Verify cluster:
```bash
kubectl get nodes
kubectl cluster-info
```

**Expected Output:**
```
NAME               STATUS   ROLES    AGE   VERSION
pool-abc123-xyz   Ready    <none>   5m    v1.28.2
pool-abc123-uvw   Ready    <none>   5m    v1.28.2
pool-abc123-rst   Ready    <none>   5m    v1.28.2
```

---

#### Task 3: Create Namespaces and RBAC

**Objective:** Set up Kubernetes namespaces and access control  
**Duration:** 15 minutes  
**Owner:** DevOps Engineer

**Steps:**

3.1 Create namespaces:
```bash
# Application namespace
kubectl create namespace phase5-production
kubectl label namespace phase5-production env=production

# Observability namespace
kubectl create namespace observability
kubectl label namespace observability monitoring=enabled

# Dapr system namespace
kubectl create namespace dapr-system
```

3.2 Create ServiceAccounts:
```yaml
# infrastructure/rbac/serviceaccounts.yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: deployment-agent-sa
  namespace: phase5-production
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: monitoring-agent-sa
  namespace: observability
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: app-service-sa
  namespace: phase5-production
```

**Apply:**
```bash
kubectl apply -f infrastructure/rbac/serviceaccounts.yaml
```

3.3 Create Roles:
```yaml
# infrastructure/rbac/roles.yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: deployment-agent-role
  namespace: phase5-production
rules:
- apiGroups: ["", "apps", "dapr.io"]
  resources: ["deployments", "services", "pods", "components", "secrets"]
  verbs: ["get", "list", "create", "update", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: monitoring-agent-role
  namespace: observability
rules:
- apiGroups: ["", "metrics.k8s.io"]
  resources: ["pods", "services", "nodes"]
  verbs: ["get", "list", "watch"]
- nonResourceURLs: ["/metrics"]
  verbs: ["get"]
```

**Apply:**
```bash
kubectl apply -f infrastructure/rbac/roles.yaml
```

3.4 Create RoleBindings:
```yaml
# infrastructure/rbac/rolebindings.yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: deployment-agent-binding
  namespace: phase5-production
subjects:
- kind: ServiceAccount
  name: deployment-agent-sa
  namespace: phase5-production
roleRef:
  kind: Role
  name: deployment-agent-role
  apiGroup: rbac.authorization.k8s.io
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: monitoring-agent-binding
  namespace: observability
subjects:
- kind: ServiceAccount
  name: monitoring-agent-sa
  namespace: observability
roleRef:
  kind: Role
  name: monitoring-agent-role
  apiGroup: rbac.authorization.k8s.io
```

**Apply:**
```bash
kubectl apply -f infrastructure/rbac/rolebindings.yaml
```

**Verification:**
```bash
kubectl get namespaces
kubectl get serviceaccounts -n phase5-production
kubectl get roles -n phase5-production
kubectl get rolebindings -n phase5-production
```

---

### Phase 2: Dapr Deployment (Tasks 4-8)

#### Task 4: Install Dapr Control Plane

**Objective:** Deploy Dapr runtime to Kubernetes  
**Duration:** 15 minutes  
**Owner:** DevOps Engineer

**Steps:**

4.1 Add Dapr Helm repository:
```bash
helm repo add dapr https://dapr.github.io/helm-charts/
helm repo update
helm search repo dapr
```

4.2 Install Dapr with high availability:
```bash
helm upgrade --install dapr dapr/dapr \
  --version 1.12.0 \
  --namespace dapr-system \
  --create-namespace \
  --set global.ha.enabled=true \
  --set global.mtls.enabled=true \
  --set global.log.level=info \
  --set global.daprControlPlaneOs=linux \
  --set global.daprControlPlaneArch=amd64 \
  --wait \
  --timeout 10m
```

4.3 Verify Dapr installation:
```bash
kubectl get pods -n dapr-system
dapr status -k
```

**Expected Output:**
```
NAME                   NAMESPACE    HEALTHY  STATUS   REPLICAS
dapr-placement-server  dapr-system  True     Running  3
dapr-operator          dapr-system  True     Running  3
dapr-sidecar-injector  dapr-system  True     Running  3
dapr-sentry            dapr-system  True     Running  3
dapr-dashboard         dapr-system  True     Running  1
```

4.4 Install Dapr CLI (if not installed):
```bash
curl -fsSL https://raw.githubusercontent.com/dapr/cli/master/install/install.sh | bash
dapr --version
```

---

#### Task 5: Deploy Dapr Components

**Objective:** Configure Dapr building blocks  
**Duration:** 30 minutes  
**Owner:** DevOps Engineer

**Steps:**

5.1 Deploy Pub/Sub Component (Kafka):
```yaml
# infrastructure/dapr/components/kafka-pubsub.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kafka-pubsub
  namespace: phase5-production
spec:
  type: pubsub.kafka
  version: v1
  metadata:
  - name: brokers
    value: "phase5-kafka-headless.phase5-production.svc.cluster.local:9092"
  - name: authType
    value: "none"
  - name: consumerGroup
    value: "phase5-services"
  - name: publishMaxBytes
    value: "1048576"
```

**Apply:**
```bash
kubectl apply -f infrastructure/dapr/components/kafka-pubsub.yaml
```

5.2 Deploy State Store (PostgreSQL):
```yaml
# infrastructure/dapr/components/postgres-statestore.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: postgres-statestore
  namespace: phase5-production
spec:
  type: state.postgresql
  version: v1
  metadata:
  - name: connectionString
    secretKeyRef:
      name: postgres-secret
      key: connection-string
  - name: maxOpenConns
    value: "20"
  - name: maxIdleConns
    value: "5"
  - name: connMaxLifetime
    value: "5m"
  - name: tableName
    value: "phase5_dapr_state"
```

**Apply:**
```bash
kubectl apply -f infrastructure/dapr/components/postgres-statestore.yaml
```

5.3 Deploy Cron Binding:
```yaml
# infrastructure/dapr/components/cron-binding.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: cron-trigger
  namespace: phase5-production
spec:
  type: bindings.cron
  version: v1
  metadata:
  - name: schedule
    value: "@every 1m"
  - name: direction
    value: "input"
```

**Apply:**
```bash
kubectl apply -f infrastructure/dapr/components/cron-binding.yaml
```

5.4 Deploy Secrets Component:
```yaml
# infrastructure/dapr/components/kubernetes-secrets.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kubernetes-secrets
  namespace: phase5-production
spec:
  type: secretstores.kubernetes
  version: v1
```

**Apply:**
```bash
kubectl apply -f infrastructure/dapr/components/kubernetes-secrets.yaml
```

5.5 Deploy Dapr Configuration:
```yaml
# infrastructure/dapr/configurations/dapr-config.yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: dapr-config
  namespace: phase5-production
spec:
  httpPipeline:
    handlers:
    - type: middleware.http.opentelemetry
  tracing:
    samplingRate: "1"
  secrets:
    scopes:
    - storeName: kubernetes-secrets
      defaultAccess: allow
```

**Apply:**
```bash
kubectl apply -f infrastructure/dapr/configurations/dapr-config.yaml
```

**Verification:**
```bash
kubectl get components -n phase5-production
kubectl get configurations -n phase5-production
```

---

### Phase 3: Kafka Setup (Tasks 6-9)

#### Task 6: Deploy Kafka Cluster

**Objective:** Set up Kafka messaging infrastructure  
**Duration:** 30 minutes  
**Owner:** Messaging Engineer

**Steps:**

6.1 Add Strimzi (Kafka operator) Helm repo:
```bash
helm repo add strimzi https://strimzi.io/charts/
helm repo update
```

6.2 Install Strimzi operator:
```bash
helm install strimzi strimzi/strimzi-kafka-operator \
  --namespace phase5-production \
  --set watchNamespaces="{phase5-production}"
```

6.3 Deploy Kafka cluster:
```yaml
# infrastructure/kafka/kafka-cluster.yaml
apiVersion: kafka.strimzi.io/v1beta2
kind: Kafka
metadata:
  name: phase5-kafka
  namespace: phase5-production
spec:
  kafka:
    version: 3.6.0
    replicas: 3
    listeners:
      - name: plain
        port: 9092
        type: internal
        tls: false
    config:
      offsets.topic.replication.factor: 3
      transaction.state.log.replication.factor: 3
      transaction.state.log.min.isr: 2
      default.replication.factor: 3
      min.insync.replicas: 2
    storage:
      type: jbod
      volumes:
      - id: 0
        type: persistent-claim
        size: 10Gi
        deleteClaim: false
  zookeeper:
    replicas: 3
    storage:
      type: persistent-claim
      size: 5Gi
      deleteClaim: false
```

**Apply:**
```bash
kubectl apply -f infrastructure/kafka/kafka-cluster.yaml
```

6.4 Wait for Kafka to be ready:
```bash
kubectl wait kafka/phase5-kafka --for=condition=Ready --timeout=300s
```

---

#### Task 7: Create Kafka Topics

**Objective:** Define messaging topics  
**Duration:** 15 minutes  
**Owner:** Messaging Engineer

**Steps:**

7.1 Create topics:
```yaml
# infrastructure/kafka/topics.yaml
apiVersion: kafka.strimzi.io/v1beta2
kind: KafkaTopic
metadata:
  name: task-events
  namespace: phase5-production
  labels:
    strimzi.io/cluster: phase5-kafka
spec:
  partitions: 6
  replicas: 3
  config:
    retention.ms: 604800000
    cleanup.policy: delete
---
apiVersion: kafka.strimzi.io/v1beta2
kind: KafkaTopic
metadata:
  name: reminder-events
  namespace: phase5-production
  labels:
    strimzi.io/cluster: phase5-kafka
spec:
  partitions: 3
  replicas: 3
  config:
    retention.ms: 604800000
    cleanup.policy: delete
---
apiVersion: kafka.strimzi.io/v1beta2
kind: KafkaTopic
metadata:
  name: notification-events
  namespace: phase5-production
  labels:
    strimzi.io/cluster: phase5-kafka
spec:
  partitions: 3
  replicas: 3
  config:
    retention.ms: 604800000
    cleanup.policy: delete
---
apiVersion: kafka.strimzi.io/v1beta2
kind: KafkaTopic
metadata:
  name: recurring-events
  namespace: phase5-production
  labels:
    strimzi.io/cluster: phase5-kafka
spec:
  partitions: 3
  replicas: 3
  config:
    retention.ms: 604800000
    cleanup.policy: delete
```

**Apply:**
```bash
kubectl apply -f infrastructure/kafka/topics.yaml
```

**Verification:**
```bash
kubectl get kafkatopics -n phase5-production
```

---

### Phase 4: CI/CD Pipeline Setup (Tasks 8-12)

#### Task 8: Configure GitHub Repository

**Objective:** Set up GitHub for CI/CD  
**Duration:** 30 minutes  
**Owner:** DevOps Lead

**Steps:**

8.1 Create GitHub repository (if not exists):
```bash
# Initialize git repo
cd F:\phase_5
git init
git remote add origin https://github.com/your-org/phase5.git
git branch -M main
```

8.2 Create required branches:
```bash
git checkout -b develop
git checkout main
```

8.3 Create `.github` directory structure:
```bash
mkdir -p .github/workflows
mkdir -p .github/ISSUE_TEMPLATE
```

---

#### Task 9: Configure GitHub Secrets

**Objective:** Securely store sensitive credentials  
**Duration:** 20 minutes  
**Owner:** DevOps Lead

**Steps:**

9.1 Get kubeconfig from cloud provider:
```bash
# DigitalOcean
doctl kubernetes cluster kubeconfig show phase5-production > kubeconfig-production
base64 -w0 kubeconfig-production > kubeconfig-production.b64

# Google Cloud
gcloud container clusters get-credentials phase5-production --zone us-central1-a
cat ~/.kube/config | base64 -w0 > kubeconfig-production.b64

# Azure
az aks get-credentials --resource-group phase5-rg --name phase5-production
cat ~/.kube/config | base64 -w0 > kubeconfig-production.b64
```

9.2 Add secrets to GitHub:
```bash
# Go to: https://github.com/your-org/phase5/settings/secrets/actions

# Add the following secrets:

KUBE_CONFIG_PRODUCTION: <content of kubeconfig-production.b64>
KUBE_CONFIG_STAGING: <content of kubeconfig-staging.b64>

SLACK_WEBHOOK_URL: https://hooks.slack.com/services/YOUR/WEBHOOK/URL

DB_PASSWORD: <your-database-password>
REDIS_PASSWORD: <your-redis-password>
JWT_SECRET: <your-jwt-secret>
```

---

#### Task 10: Create CI/CD Workflow

**Objective:** Automate build, test, and deployment  
**Duration:** 45 minutes  
**Owner:** DevOps Engineer

**Steps:**

10.1 Create workflow file:
```yaml
# .github/workflows/ci-cd-production.yml
name: Phase V Production CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  REGISTRY: ghcr.io
  IMAGE_PREFIX: ${{ github.repository_owner }}/phase5

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm test
      
      - name: Build
        run: npm run build

  build-images:
    needs: build-and-test
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [backend, notification-service, websocket-service, recurring-service]
    steps:
      - uses: actions/checkout@v3
      
      - name: Login to Registry
        uses: docker/login-action@v2
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      
      - name: Build and push
        uses: docker/build-push-action@v4
        with:
          context: services/${{ matrix.service }}
          push: true
          tags: |
            ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:${{ github.sha }}

  deploy-staging:
    needs: build-images
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure kubectl
        run: |
          mkdir -p ~/.kube
          echo "${{ secrets.KUBE_CONFIG_STAGING }}" | base64 -d > ~/.kube/config
      
      - name: Deploy
        run: |
          kubectl apply -f k8s/staging/ -n phase5-staging
          kubectl wait --for=condition=available deployment --all -n phase5-staging --timeout=300s

  deploy-production:
    needs: [build-images, deploy-staging]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure kubectl
        run: |
          mkdir -p ~/.kube
          echo "${{ secrets.KUBE_CONFIG_PRODUCTION }}" | base64 -d > ~/.kube/config
      
      - name: Deploy
        run: |
          kubectl apply -f k8s/production/ -n phase5-production
          kubectl wait --for=condition=available deployment --all -n phase5-production --timeout=300s
      
      - name: Notify Slack
        uses: slackapi/slack-github-action@v1.23.0
        with:
          payload: '{"text": "Deployment Successful!"}'
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

10.2 Commit and push workflow:
```bash
git add .github/workflows/ci-cd-production.yml
git commit -m "Add CI/CD production workflow"
git push origin main
```

---

### Phase 5: Monitoring Setup (Tasks 11-14)

#### Task 11: Deploy Prometheus and Grafana

**Objective:** Set up monitoring stack  
**Duration:** 40 minutes  
**Owner:** SRE Engineer

**Steps:**

11.1 Add Prometheus Helm repo:
```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
```

11.2 Install Prometheus:
```bash
helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace observability \
  --create-namespace \
  --set prometheus.service.type=ClusterIP \
  --set grafana.service.type=ClusterIP \
  --set alertmanager.service.type=ClusterIP \
  --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false
```

11.3 Access Grafana:
```bash
kubectl port-forward svc/prometheus-grafana -n observability 3000:80
# Username: admin
# Password: prom-operator (get from secret)
kubectl get secret prometheus-grafana -n observability -o jsonpath="{.data.admin-password}" | base64 -d
```

---

#### Task 12: Configure Alerts

**Objective:** Set up alerting rules  
**Duration:** 30 minutes  
**Owner:** SRE Engineer

**Steps:**

12.1 Create alert rules:
```yaml
# monitoring/alerts/phase5-alerts.yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: phase5-alerts
  namespace: observability
spec:
  groups:
  - name: phase5.rules
    rules:
    - alert: HighErrorRate
      expr: |
        sum(rate(http_requests_total{namespace="phase5-production",status_code=~"5.."}[5m])) 
        / sum(rate(http_requests_total{namespace="phase5-production"}[5m])) > 0.05
      for: 5m
      labels:
        severity: critical
      annotations:
        summary: "High error rate detected"
        description: "Error rate is {{ $value | humanizePercentage }}"
    
    - alert: PodNotReady
      expr: |
        kube_pod_status_ready{namespace="phase5-production",condition="true"} == 0
      for: 5m
      labels:
        severity: warning
      annotations:
        summary: "Pod {{ $labels.pod }} is not ready"
```

**Apply:**
```bash
kubectl apply -f monitoring/alerts/phase5-alerts.yaml
```

---

### Phase 6: Security & Final Steps (Tasks 13-15)

#### Task 13: Deploy Secrets

**Objective:** Create Kubernetes secrets  
**Duration:** 20 minutes  
**Owner:** DevOps Engineer

**Steps:**

13.1 Create secrets manifest:
```yaml
# infrastructure/secrets/secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: postgres-secret
  namespace: phase5-production
type: Opaque
stringData:
  connection-string: "postgresql://admin:password@postgres:5432/phase5"
  username: "admin"
  password: "password"
---
apiVersion: v1
kind: Secret
metadata:
  name: redis-secret
  namespace: phase5-production
type: Opaque
stringData:
  password: "redis-password"
---
apiVersion: v1
kind: Secret
metadata:
  name: phase5-secrets
  namespace: phase5-production
type: Opaque
stringData:
  jwt-secret: "your-jwt-secret-here"
  database-url: "postgresql://admin:password@postgres:5432/phase5"
```

**Apply:**
```bash
kubectl apply -f infrastructure/secrets/secrets.yaml
```

---

#### Task 14: Deploy Services

**Objective:** Deploy all microservices  
**Duration:** 30 minutes  
**Owner:** DevOps Engineer

**Steps:**

14.1 Deploy all services:
```bash
kubectl apply -f k8s/production/ -n phase5-production
```

14.2 Wait for deployments:
```bash
kubectl wait --for=condition=available deployment --all -n phase5-production --timeout=300s
```

14.3 Verify deployment:
```bash
kubectl get pods -n phase5-production
kubectl get services -n phase5-production
kubectl get components -n phase5-production
```

---

#### Task 15: Final Verification

**Objective:** Confirm everything is working  
**Duration:** 30 minutes  
**Owner:** DevOps Lead

**Steps:**

15.1 Check all components:
```bash
echo "=== Cluster Status ==="
kubectl cluster-info

echo "=== Namespaces ==="
kubectl get namespaces

echo "=== Pods ==="
kubectl get pods -n phase5-production

echo "=== Dapr Components ==="
kubectl get components -n phase5-production

echo "=== Kafka Topics ==="
kubectl get kafkatopics -n phase5-production

echo "=== Services ==="
kubectl get services -n phase5-production
```

15.2 Test API endpoint:
```bash
# Get load balancer IP
kubectl get svc backend -n phase5-production

# Test health endpoint
curl http://<LOAD_BALANCER_IP>/health
```

15.3 Test CI/CD pipeline:
```bash
# Make a small change
echo "# Test" >> README.md
git add README.md
git commit -m "Test CI/CD pipeline"
git push origin main

# Watch pipeline at: https://github.com/your-org/phase5/actions
```

---

### 19.2 Deployment Timeline

| Phase | Tasks | Duration | Cumulative |
|-------|-------|----------|------------|
| 1 | Cluster Setup (1-3) | 65 min | 65 min |
| 2 | Dapr Deployment (4-5) | 45 min | 110 min |
| 3 | Kafka Setup (6-7) | 45 min | 155 min |
| 4 | CI/CD Pipeline (8-10) | 95 min | 250 min |
| 5 | Monitoring (11-12) | 70 min | 320 min |
| 6 | Security & Final (13-15) | 80 min | 400 min |

**Total Estimated Time:** ~6-7 hours (first deployment)  
**Subsequent Deployments:** ~1-2 hours (automated via CI/CD)

---

### 19.3 Milestone Checklist

- [ ] Cloud account created and configured
- [ ] Kubernetes cluster running (3+ nodes)
- [ ] Namespaces and RBAC configured
- [ ] Dapr control plane installed
- [ ] All Dapr components deployed
- [ ] Kafka cluster operational
- [ ] Kafka topics created
- [ ] GitHub repository configured
- [ ] GitHub secrets added
- [ ] CI/CD workflow working
- [ ] Prometheus and Grafana deployed
- [ ] Alerts configured
- [ ] Kubernetes secrets created
- [ ] All services deployed and healthy
- [ ] API endpoint accessible
- [ ] CI/CD pipeline tested

---

### 19.4 Rollback Procedures

**Rollback Single Service:**
```bash
kubectl rollout undo deployment/backend -n phase5-production
kubectl rollout status deployment/backend -n phase5-production
```

**Rollback All Services:**
```bash
kubectl rollout undo deployment --all -n phase5-production
```

**Rollback via CI/CD:**
```yaml
# In GitHub Actions, previous deployment is automatically saved
# Go to Actions → Select failed workflow → Re-run previous successful run
```

---

**END OF PART C EXECUTION PLAN**

*This plan provides actionable, step-by-step instructions for deploying Phase V to cloud infrastructure. Follow each task sequentially for successful production deployment.*

*Part C Plan Added: February 20, 2026*


---

## 18. Part B: Local Deployment Execution Plan (Minikube + Dapr)

### 18.1 Overview

This execution plan provides step-by-step procedures to deploy the Phase V distributed task management system locally using Minikube and Dapr. The plan is implementation-ready and can be followed directly without additional design decisions.

**Deployment Goals:**
- Functional local Kubernetes cluster with Minikube
- Dapr runtime installed and configured
- All services deployed with sidecars
- Pub/Sub, State Store, Cron, Secrets configured
- Full observability and debugging capability
- Deterministic, reproducible deployment

**Estimated Duration:** 2-3 hours for initial setup  
**Team Required:** 1-2 engineers

---

### 18.2 Pre-Deployment Preparation

#### Step 1: Install Prerequisites (30 minutes)

**1.1 Install Docker Desktop**
```bash
# Windows (PowerShell as Administrator)
winget install Docker.DockerDesktop

# Verify installation
docker --version
# Expected: Docker version 24.x.x

docker-compose --version
# Expected: Docker Compose version v2.x.x
```

**1.2 Install Minikube**
```bash
# Windows (PowerShell as Administrator)
winget install minikube

# Verify installation
minikube version
# Expected: minikube version: v1.32.0 or higher
```

**1.3 Install kubectl**
```bash
# Windows (PowerShell as Administrator)
winget install kubectl

# Verify installation
kubectl version --client
# Expected: Client Version: v1.28.0 or higher
```

**1.4 Install Dapr CLI**
```bash
# Windows (PowerShell as Administrator)
winget install dapr.cli

# Verify installation
dapr --version
# Expected: CLI version: 1.12.0 or higher
```

**1.5 Install Helm (Optional but Recommended)**
```bash
# Windows (PowerShell as Administrator)
winget install Helm.Helm

# Verify installation
helm version
# Expected: version.BuildInfo{Version:"v3.13.x"}
```

**Validation Checkpoint 1.1:**
```bash
# Run prerequisite check
echo "Checking prerequisites..."
docker --version && \
minikube version && \
kubectl version --client && \
dapr --version && \
helm version

# All commands should return version information
```

---

#### Step 2: Prepare Project Structure (15 minutes)

**2.1 Clone/Initialize Repository**
```bash
cd F:\phase_5

# Verify project structure
ls services/
# Expected: backend, notification-service, websocket-service, recurring-service, frontend

ls infrastructure/
# Expected: k8s, dapr, kafka directories
```

**2.2 Create Required Directories**
```bash
# Create logs directory
mkdir logs

# Create .env.local from example
cp .env.example .env.local
```

**2.3 Verify Service Dockerfiles**
```bash
# Check each service has Dockerfile
ls services/backend/Dockerfile
ls services/notification-service/Dockerfile
ls services/websocket-service/Dockerfile
ls services/recurring-service/Dockerfile
ls services/frontend/Dockerfile
```

**Validation Checkpoint 2.1:**
```bash
# Count expected files
echo "Checking project structure..."
test -f services/backend/package.json && echo "✓ Backend exists"
test -f services/notification-service/package.json && echo "✓ Notification Service exists"
test -f services/websocket-service/package.json && echo "✓ WebSocket Service exists"
test -f services/recurring-service/package.json && echo "✓ Recurring Service exists"
test -f infrastructure/dapr/components.yaml && echo "✓ Dapr components exist"
```

---

### 18.3 Cluster Setup

#### Step 3: Start Minikube Cluster (10 minutes)

**3.1 Start Minikube**
```bash
minikube start \
  --cpus=4 \
  --memory=8192 \
  --disk-size=40gb \
  --driver=docker \
  --container-runtime=docker \
  --kubernetes-version=v1.28.0 \
  --namespace=phase5
```

**3.2 Verify Cluster Status**
```bash
minikube status

# Expected output:
# minikube
# type: Control Plane
# host: Running
# kubelet: Running
# apiserver: Running
# kubeconfig: Generated
```

**3.3 Configure kubectl Context**
```bash
# Set context to minikube
kubectl config use-context minikube

# Verify context
kubectl config current-context
# Expected: minikube

# Check cluster access
kubectl cluster-info

# Expected: Kubernetes control plane is running
```

**3.4 Enable Minikube Addons**
```bash
# Enable metrics server
minikube addons enable metrics-server

# Enable ingress
minikube addons enable ingress

# Enable dashboard (optional)
minikube addons enable dashboard

# Verify addons
minikube addons list

# Expected: ingress and metrics-server should be 'enabled'
```

**Validation Checkpoint 3.1:**
```bash
# Verify cluster is ready
kubectl get nodes

# Expected output:
# NAME       STATUS   ROLES           AGE   VERSION
# minikube   Ready    control-plane   2m    v1.28.0

kubectl get namespaces

# Expected: default, kube-system, kube-public, etc.
```

---

#### Step 4: Initialize Dapr on Kubernetes (10 minutes)

**4.1 Initialize Dapr**
```bash
dapr init -k

# This installs:
# - Dapr control plane components
# - CRDs (Custom Resource Definitions)
# - Default configuration
```

**4.2 Verify Dapr Installation**
```bash
# Check Dapr status
dapr status -k

# Expected output:
# NAME                   NAMESPACE    HEALTHY  STATUS   REPLICAS  VERSION      AGE  CREATED
# dapr-placement-server  default      True     Running  1         1.12.x       1m   2026-02-20
# dapr-operator          default      True     Running  1         1.12.x       1m   2026-02-20
# dapr-sidecar-injector  default      True     Running  1         1.12.x       1m   2026-02-20
# dapr-sentry            default      True     Running  1         1.12.x       1m   2026-02-20
# dapr-dashboard         default      True     Running  1         0.13.x       1m   2026-02-20
```

**4.3 Verify Dapr CRDs**
```bash
# List Dapr CRDs
kubectl get crds | grep dapr.io

# Expected:
# components.dapr.io
# configurations.dapr.io
# subscriptions.dapr.io
# resiliencies.dapr.io
```

**4.4 View Dapr Logs (if needed)**
```bash
# View operator logs
kubectl logs -n default -l app=dapr-operator -f

# View placement logs
kubectl logs -n default -l app=dapr-placement-server -f
```

**Validation Checkpoint 4.1:**
```bash
# Comprehensive Dapr check
echo "Checking Dapr installation..."
dapr status -k | grep -q "Running" && echo "✓ Dapr control plane running"
kubectl get crds | grep -q "dapr.io" && echo "✓ Dapr CRDs installed"
kubectl get pods -n default | grep -q "dapr" && echo "✓ Dapr pods running"
```

---

#### Step 5: Create Phase 5 Namespace (5 minutes)

**5.1 Create Namespace**
```bash
kubectl create namespace phase5

# Expected: namespace/phase5 created
```

**5.2 Label Namespace for Dapr**
```bash
kubectl label namespace phase5 dapr.io/enabled=true

# Expected: namespace/phase5 labeled
```

**5.3 Set Default Namespace**
```bash
kubectl config set-context --current --namespace=phase5

# Verify
kubectl config view --minify | grep namespace:
# Expected: namespace: phase5
```

**Validation Checkpoint 5.1:**
```bash
kubectl get namespace phase5

# Expected:
# NAME     STATUS   AGE
# phase5   Active   30s
```

---

### 18.4 Infrastructure Deployment

#### Step 6: Deploy Infrastructure Services (15 minutes)

**6.1 Deploy Redis**
```bash
# Create Redis StatefulSet
kubectl apply -f infrastructure/k8s/infrastructure/redis-statefulset.yaml -n phase5

# Expected: statefulset.apps/redis created

# Create Redis Service
kubectl apply -f infrastructure/k8s/infrastructure/redis-service.yaml -n phase5

# Expected: service/redis-master created
```

**6.2 Deploy PostgreSQL**
```bash
# Create PostgreSQL StatefulSet
kubectl apply -f infrastructure/k8s/infrastructure/postgres-statefulset.yaml -n phase5

# Expected: statefulset.apps/postgres created

# Create PostgreSQL Service
kubectl apply -f infrastructure/k8s/infrastructure/postgres-service.yaml -n phase5

# Expected: service/postgres created
```

**6.3 Deploy Redpanda (Kafka)**
```bash
# Create Redpanda StatefulSet
kubectl apply -f infrastructure/k8s/infrastructure/redpanda-statefulset.yaml -n phase5

# Expected: statefulset.apps/redpanda created

# Create Redpanda Service
kubectl apply -f infrastructure/k8s/infrastructure/redpanda-service.yaml -n phase5

# Expected: service/redpanda created
```

**6.4 Wait for Infrastructure to be Ready**
```bash
# Wait for Redis
kubectl wait --for=condition=Ready pod/redis-0 -n phase5 --timeout=300s

# Wait for PostgreSQL
kubectl wait --for=condition=Ready pod/postgres-0 -n phase5 --timeout=300s

# Wait for Redpanda
kubectl wait --for=condition=Ready pod/redpanda-0 -n phase5 --timeout=300s
```

**6.5 Verify Infrastructure**
```bash
# Check all infrastructure pods
kubectl get statefulsets -n phase5

# Expected:
# NAME       READY   AGE
# redis      1/1     2m
# postgres   1/1     2m
# redpanda   1/1     1m

# Test Redis connectivity
kubectl run redis-test --image=redis:7-alpine -n phase5 --rm -it -- redis-cli -h redis-master ping
# Expected: PONG

# Test PostgreSQL connectivity
kubectl run postgres-test --image=postgres:15-alpine -n phase5 --rm -it -- \
  psql -h postgres -U admin -d phase5 -c "SELECT 1"
# Expected: ?column? = 1
```

**Validation Checkpoint 6.1:**
```bash
echo "Checking infrastructure..."
kubectl get pods -n phase5 | grep -q "redis-0" && echo "✓ Redis running"
kubectl get pods -n phase5 | grep -q "postgres-0" && echo "✓ PostgreSQL running"
kubectl get pods -n phase5 | grep -q "redpanda-0" && echo "✓ Redpanda running"
```

---

#### Step 7: Deploy Kubernetes Secrets (5 minutes)

**7.1 Create Secrets**
```bash
# Apply all secrets
kubectl apply -f infrastructure/dapr/secrets.yaml -n phase5

# Expected:
# secret/phase5-secrets created
# secret/postgres-secret created
# secret/redis-secret created
```

**7.2 Verify Secrets**
```bash
# List secrets
kubectl get secrets -n phase5

# Expected:
# NAME            TYPE     DATA   AGE
# phase5-secrets  Opaque   3      30s
# postgres-secret Opaque   2      30s
# redis-secret    Opaque   1      30s

# Verify secret content (optional)
kubectl get secret phase5-secrets -n phase5 -o jsonpath='{.data}' | jq
```

**7.3 Initialize Database**
```bash
# Run database initialization
kubectl apply -f database/init.sql -n phase5

# Or manually:
kubectl run db-init --image=postgres:15-alpine -n phase5 --rm -it -- \
  psql -h postgres -U admin -d phase5 -f /init.sql
```

**Validation Checkpoint 7.1:**
```bash
# Verify secrets exist
kubectl get secret phase5-secrets -n phase5 && echo "✓ Secrets created"

# Verify database tables
kubectl run db-check --image=postgres:15-alpine -n phase5 --rm -it -- \
  psql -h postgres -U admin -d phase5 -c "\dt"
# Expected: tasks, reminders, recurring_patterns tables
```

---

#### Step 8: Deploy Dapr Components (10 minutes)

**8.1 Deploy Pub/Sub Component**
```bash
# Apply pubsub configuration
kubectl apply -f infrastructure/dapr/pubsub.yaml -n phase5

# Expected: component.dapr.io/pubsub created
```

**8.2 Deploy State Store Component**
```bash
# Apply statestore configuration
kubectl apply -f infrastructure/dapr/statestore.yaml -n phase5

# Expected: component.dapr.io/statestore created
```

**8.3 Deploy Cron Binding**
```bash
# Apply cron binding configuration
kubectl apply -f infrastructure/dapr/cron-binding.yaml -n phase5

# Expected: component.dapr.io/cron-trigger created
```

**8.4 Deploy Kafka Pub/Sub (Optional)**
```bash
# Apply Kafka pubsub configuration
kubectl apply -f infrastructure/dapr/kafka-pubsub.yaml -n phase5

# Expected: component.dapr.io/kafka-pubsub created
```

**8.5 Deploy Event Subscriptions**
```bash
# Apply subscriptions
kubectl apply -f infrastructure/dapr/subscriptions.yaml -n phase5

# Expected:
# subscription.dapr.io/task-events-sub created
# subscription.dapr.io/reminder-events-sub created
# subscription.dapr.io/websocket-broadcast-sub created
```

**8.6 Verify Dapr Components**
```bash
# List all components
kubectl get components -n phase5

# Expected:
# NAME            AGE
# pubsub          2m
# statestore      2m
# cron-trigger    1m
# kafka-pubsub    1m

# List subscriptions
kubectl get subscriptions -n phase5

# Expected:
# NAME                 AGE
# task-events-sub      1m
# reminder-events-sub  1m
# websocket-broadcast  1m
```

**Validation Checkpoint 8.1:**
```bash
echo "Checking Dapr components..."
kubectl get components -n phase5 | grep -q "pubsub" && echo "✓ Pub/Sub configured"
kubectl get components -n phase5 | grep -q "statestore" && echo "✓ State Store configured"
kubectl get components -n phase5 | grep -q "cron" && echo "✓ Cron binding configured"
kubectl get subscriptions -n phase5 | grep -q "subscription" && echo "✓ Subscriptions configured"
```

---

### 18.5 Application Services Deployment

#### Step 9: Build and Load Service Images (20 minutes)

**9.1 Build Backend Service**
```bash
cd services/backend

# Build Docker image
docker build -t phase5/backend:latest .

# Expected: Successfully built phase5/backend:latest

# Load to Minikube
minikube image load phase5/backend:latest

# Expected: Image loaded successfully

cd ../..
```

**9.2 Build Notification Service**
```bash
cd services/notification-service

docker build -t phase5/notification-service:latest .
minikube image load phase5/notification-service:latest

cd ../..
```

**9.3 Build WebSocket Service**
```bash
cd services/websocket-service

docker build -t phase5/websocket-service:latest .
minikube image load phase5/websocket-service:latest

cd ../..
```

**9.4 Build Recurring Service**
```bash
cd services/recurring-service

docker build -t phase5/recurring-service:latest .
minikube image load phase5/recurring-service:latest

cd ../..
```

**9.5 Build Frontend (if applicable)**
```bash
cd services/frontend

docker build -t phase5/frontend:latest .
minikube image load phase5/frontend:latest

cd ../..
```

**9.6 Verify Images**
```bash
# List loaded images
minikube image list | grep phase5

# Expected:
# phase5/backend:latest
# phase5/notification-service:latest
# phase5/websocket-service:latest
# phase5/recurring-service:latest
# phase5/frontend:latest
```

**Validation Checkpoint 9.1:**
```bash
echo "Checking service images..."
minikube image list | grep -q "phase5/backend" && echo "✓ Backend image loaded"
minikube image list | grep -q "phase5/notification-service" && echo "✓ Notification image loaded"
minikube image list | grep -q "phase5/websocket-service" && echo "✓ WebSocket image loaded"
minikube image list | grep -q "phase5/recurring-service" && echo "✓ Recurring image loaded"
```

---

#### Step 10: Deploy Application Services (15 minutes)

**10.1 Deploy Backend Service**
```bash
# Apply backend deployment
kubectl apply -f infrastructure/k8s/deployments/backend-deployment.yaml -n phase5

# Expected: deployment.apps/backend created

# Apply backend service
kubectl apply -f infrastructure/k8s/services/backend-service.yaml -n phase5

# Expected: service/backend created
```

**10.2 Deploy Notification Service**
```bash
kubectl apply -f infrastructure/k8s/deployments/notification-deployment.yaml -n phase5
kubectl apply -f infrastructure/k8s/services/notification-service.yaml -n phase5
```

**10.3 Deploy WebSocket Service**
```bash
kubectl apply -f infrastructure/k8s/deployments/websocket-deployment.yaml -n phase5
kubectl apply -f infrastructure/k8s/services/websocket-service.yaml -n phase5
```

**10.4 Deploy Recurring Service**
```bash
kubectl apply -f infrastructure/k8s/deployments/recurring-deployment.yaml -n phase5
kubectl apply -f infrastructure/k8s/services/recurring-service.yaml -n phase5
```

**10.5 Deploy Frontend (if applicable)**
```bash
kubectl apply -f infrastructure/k8s/deployments/frontend-deployment.yaml -n phase5
kubectl apply -f infrastructure/k8s/services/frontend-service.yaml -n phase5
```

**10.6 Wait for Deployments**
```bash
# Wait for all deployments to be ready
kubectl wait --for=condition=available deployment --all -n phase5 --timeout=300s

# Expected: All deployments ready
```

**10.7 Verify Deployments**
```bash
# List all deployments
kubectl get deployments -n phase5

# Expected:
# NAME                   READY   UP-TO-DATE   AVAILABLE   AGE
# backend                3/3     3            3           2m
# notification-service   2/2     2            2           2m
# websocket-service      2/2     2            2           1m
# recurring-service      2/2     2            2           1m

# List all pods
kubectl get pods -n phase5

# Expected: All pods Running with 2/2 containers (app + Dapr sidecar)
```

**Validation Checkpoint 10.1:**
```bash
echo "Checking service deployments..."
kubectl get deployment backend -n phase5 | grep -q "3/3" && echo "✓ Backend deployed"
kubectl get deployment notification-service -n phase5 | grep -q "2/2" && echo "✓ Notification deployed"
kubectl get deployment websocket-service -n phase5 | grep -q "2/2" && echo "✓ WebSocket deployed"
kubectl get deployment recurring-service -n phase5 | grep -q "2/2" && echo "✓ Recurring deployed"
```

---

#### Step 11: Configure Ingress (5 minutes)

**11.1 Apply Ingress Configuration**
```bash
kubectl apply -f infrastructure/k8s/ingress/ingress.yaml -n phase5

# Expected: ingress.networking.k8s.io/phase5-ingress created
```

**11.2 Get Minikube IP**
```bash
minikube ip

# Expected: 192.168.49.2 (or similar)
```

**11.3 Update Hosts File**
```bash
# Windows (PowerShell as Administrator)
Add-Content -Path "C:\Windows\System32\drivers\etc\hosts" -Value "$(minikube ip) phase5.local"

# Linux/Mac
echo "$(minikube ip) phase5.local" | sudo tee -a /etc/hosts
```

**11.4 Verify Ingress**
```bash
kubectl get ingress -n phase5

# Expected:
# NAME            CLASS   HOSTS         ADDRESS        PORTS   AGE
# phase5-ingress  nginx   phase5.local  192.168.49.2   80      1m
```

**Validation Checkpoint 11.1:**
```bash
# Test ingress
curl -H "Host: phase5.local" http://$(minikube ip)/health

# Expected: {"status":"healthy","services":{...}}
```

---

### 18.6 Verification & Testing

#### Step 12: Comprehensive Verification (15 minutes)

**12.1 Check All Resources**
```bash
# Complete cluster status
echo "=== NAMESPACE ==="
kubectl get namespace phase5

echo "=== PODS ==="
kubectl get pods -n phase5

echo "=== DEPLOYMENTS ==="
kubectl get deployments -n phase5

echo "=== SERVICES ==="
kubectl get services -n phase5

echo "=== INGRESS ==="
kubectl get ingress -n phase5

echo "=== DAPR COMPONENTS ==="
kubectl get components -n phase5

echo "=== DAPR SUBSCRIPTIONS ==="
kubectl get subscriptions -n phase5

echo "=== SECRETS ==="
kubectl get secrets -n phase5
```

**12.2 Test Health Endpoints**
```bash
# Backend health
curl http://phase5.local/health

# Expected: {"status":"healthy","service":"backend",...}

# Notification service health
curl http://phase5.local/api/v1/notifications/health

# Expected: {"status":"healthy","service":"notification-service",...}

# WebSocket service health
curl http://phase5.local/api/v1/ws/health

# Expected: {"status":"healthy","service":"websocket-service",...}
```

**12.3 Test Task API**
```bash
# Create a task
curl -X POST http://phase5.local/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Task","description":"Deployment verification","priority":"high"}'

# Expected: {"task":{"id":"uuid","title":"Test Task",...}}

# List tasks
curl http://phase5.local/api/v1/tasks

# Expected: {"tasks":[...]}
```

**12.4 Test Event Publishing**
```bash
# Publish event via Dapr
curl -X POST http://localhost:3500/v1.0/publish/pubsub/task.events \
  -H "Content-Type: application/json" \
  -d '{"type":"task.created","data":{"task_id":"test-123"}}'

# Expected: {"success":true}

# Check notification service logs for event
kubectl logs -n phase5 -l app=notification-service | grep "task.created"
```

**12.5 Test State Management**
```bash
# Save state via Dapr
curl -X POST http://localhost:3500/v1.0/state/statestore \
  -H "Content-Type: application/json" \
  -d '[{"key":"test:key","value":{"data":"deployment-test"}}]'

# Retrieve state
curl http://localhost:3500/v1.0/state/statestore/test:key

# Expected: {"data":"deployment-test"}
```

**Validation Checkpoint 12.1:**
```bash
echo "=== DEPLOYMENT VERIFICATION COMPLETE ==="
echo ""
echo "✓ All pods running"
echo "✓ All deployments available"
echo "✓ Health endpoints responding"
echo "✓ Task API working"
echo "✓ Event publishing working"
echo "✓ State management working"
echo ""
echo "Access URLs:"
echo "  Frontend:    http://phase5.local"
echo "  Backend API: http://phase5.local/api/v1/tasks"
echo "  WebSocket:   ws://phase5.local/ws"
echo "  Health:      http://phase5.local/health"
```

---

### 18.7 Logging & Monitoring

#### Step 13: Configure Logging (10 minutes)

**13.1 View Service Logs**
```bash
# Backend logs
kubectl logs -n phase5 -l app=backend -f

# Notification service logs
kubectl logs -n phase5 -l app=notification-service -f

# WebSocket service logs
kubectl logs -n phase5 -l app=websocket-service -f

# Recurring service logs
kubectl logs -n phase5 -l app=recurring-service -f
```

**13.2 View Dapr Sidecar Logs**
```bash
# Backend sidecar logs
kubectl logs -n phase5 -l app=backend -c daprd -f

# All sidecar logs
kubectl logs -n phase5 -l dapr.io/sidecar=true -f
```

**13.3 View Logs with Timestamps**
```bash
kubectl logs -n phase5 -l app=backend --timestamps=true

# Filter by time range
kubectl logs -n phase5 -l app=backend --since=1h
```

**13.4 Export Logs**
```bash
# Export to file
kubectl logs -n phase5 -l app=backend > logs/backend-$(date +%Y%m%d-%H%M%S).log
```

---

#### Step 14: Configure Monitoring (10 minutes)

**14.1 Start Dapr Dashboard**
```bash
dapr dashboard -k

# Access at: http://localhost:8080
```

**14.2 Access Metrics**
```bash
# Port forward metrics
kubectl port-forward svc/backend 9090 -n phase5

# View metrics
curl http://localhost:9090/metrics
```

**14.3 View Pod Metrics**
```bash
kubectl top pods -n phase5

# Expected:
# NAME                   CPU(cores)   MEMORY(bytes)
# backend-xxxxx          45m          156Mi
# notification-xxxxx     23m          98Mi
# websocket-xxxxx        34m          112Mi
# recurring-xxxxx        18m          87Mi
```

---

### 18.8 Rollback Procedures

#### Step 15: Rollback Steps (if needed)

**15.1 Rollback Single Service**
```bash
# Rollback backend deployment
kubectl rollout undo deployment/backend -n phase5

# Check rollback status
kubectl rollout status deployment/backend -n phase5

# View rollout history
kubectl rollout history deployment/backend -n phase5
```

**15.2 Rollback All Services**
```bash
# Delete all deployments
kubectl delete deployments -n phase5

# Re-deploy from previous known good state
kubectl apply -f infrastructure/k8s/deployments/ -n phase5
```

**15.3 Rollback Dapr Components**
```bash
# Delete and re-apply components
kubectl delete -f infrastructure/dapr/components.yaml -n phase5
kubectl apply -f infrastructure/dapr/components.yaml -n phase5
```

**15.4 Full Environment Reset**
```bash
# Run reset script
./scripts/reset.sh

# Or manually:
kubectl delete namespace phase5
dapr uninstall -k
minikube delete

# Start fresh
./scripts/start-local.sh
```

---

### 18.9 Testing Checkpoints

#### Testing Milestones

**Checkpoint A: Infrastructure Ready**
- [ ] Redis responding to PING
- [ ] PostgreSQL accepting connections
- [ ] Redpanda brokers running
- [ ] All StatefulSets Ready

**Checkpoint B: Dapr Ready**
- [ ] All control plane pods Running
- [ ] Pub/Sub component deployed
- [ ] State Store component deployed
- [ ] Cron binding deployed
- [ ] Subscriptions configured

**Checkpoint C: Services Ready**
- [ ] All pods Running (2/2 containers)
- [ ] All deployments Available
- [ ] Health endpoints responding
- [ ] Services exposed via ClusterIP

**Checkpoint D: Integration Ready**
- [ ] Task API creating tasks
- [ ] Events publishing to Pub/Sub
- [ ] Notification service receiving events
- [ ] State management working
- [ ] WebSocket connections accepted

**Checkpoint E: Production Simulation**
- [ ] Full event flow working
- [ ] Scheduled tasks triggering
- [ ] Real-time broadcasts working
- [ ] Logs visible
- [ ] Metrics accessible

---

### 18.10 Deployment Summary

#### Final Status Check

```bash
#!/bin/bash
# Final verification script

echo "============================================"
echo "Phase V Part B - Deployment Summary"
echo "============================================"
echo ""

echo "CLUSTER STATUS"
minikube status
echo ""

echo "DAPR STATUS"
dapr status -k
echo ""

echo "PODS STATUS"
kubectl get pods -n phase5
echo ""

echo "DEPLOYMENTS STATUS"
kubectl get deployments -n phase5
echo ""

echo "SERVICES STATUS"
kubectl get services -n phase5
echo ""

echo "DAPR COMPONENTS"
kubectl get components -n phase5
echo ""

echo "INGRESS STATUS"
kubectl get ingress -n phase5
echo ""

echo "============================================"
echo "ACCESS INFORMATION"
echo "============================================"
echo "Frontend:      http://phase5.local"
echo "Backend API:   http://phase5.local/api/v1/tasks"
echo "WebSocket:     ws://phase5.local/ws"
echo "Health Check:  http://phase5.local/health"
echo "Dapr Dashboard: http://localhost:8080"
echo ""
echo "Minikube IP:   $(minikube ip)"
echo "============================================"
```

---

## 19. Part B Timeline & Milestones

### 19.1 Deployment Timeline

| Step | Task | Duration | Cumulative |
|------|------|----------|------------|
| 1 | Install Prerequisites | 30 min | 30 min |
| 2 | Prepare Project Structure | 15 min | 45 min |
| 3 | Start Minikube Cluster | 10 min | 55 min |
| 4 | Initialize Dapr | 10 min | 65 min |
| 5 | Create Namespace | 5 min | 70 min |
| 6 | Deploy Infrastructure | 15 min | 85 min |
| 7 | Deploy Secrets | 5 min | 90 min |
| 8 | Deploy Dapr Components | 10 min | 100 min |
| 9 | Build Service Images | 20 min | 120 min |
| 10 | Deploy Services | 15 min | 135 min |
| 11 | Configure Ingress | 5 min | 140 min |
| 12 | Verification | 15 min | 155 min |
| 13 | Configure Logging | 10 min | 165 min |
| 14 | Configure Monitoring | 10 min | 175 min |

**Total Estimated Time:** ~3 hours (first time)  
**Subsequent Deployments:** ~1 hour (images cached)

### 19.2 Milestone Checklist

- [ ] Prerequisites installed
- [ ] Minikube cluster running
- [ ] Dapr initialized
- [ ] Infrastructure deployed
- [ ] Dapr components configured
- [ ] Services deployed with sidecars
- [ ] Ingress configured
- [ ] All health checks passing
- [ ] Event flow verified
- [ ] Logging configured
- [ ] Monitoring accessible

---

## 20. Part B Risk Management

### 20.1 Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| Minikube fails to start | Insufficient resources | Increase CPU/memory allocation |
| Dapr not initializing | Network connectivity | Check Docker network, restart Minikube |
| Pods stuck in Pending | Resource quota exceeded | Increase quota or reduce replicas |
| Services not responding | Port conflict | Check port exposure, verify services |
| Events not flowing | Subscription misconfiguration | Verify topic names and routes |
| State not persisting | Database connection issue | Check secrets, connection strings |

### 20.2 Rollback Triggers

Rollback if:
- Critical service fails health check > 5 minutes
- Event flow broken for > 10 minutes
- Data corruption detected
- Security vulnerability discovered

---

**END OF PART B EXECUTION PLAN**

*This plan provides a complete, step-by-step procedure for deploying Phase V locally with Minikube and Dapr. Follow each step sequentially for successful deployment.*

*Part B Plan Added: February 20, 2026*
