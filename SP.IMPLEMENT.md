# SP.IMPLEMENT — Phase V Implementation Guide

**Document Version:** 1.0.0  
**Status:** Ready for Implementation  
**Date:** February 19, 2026  
**Based On:** SP.CONSTITUTION.md, SP.SPECIFY.md, SP.PLAN.md, SP.TASK.md  

---

## Table of Contents

1. [Implementation Overview](#1-implementation-overview)
2. [Phase 1: Project Initialization](#2-phase-1-project-initialization)
3. [Phase 2: Task Service Implementation](#3-phase-2-task-service-implementation)
4. [Phase 3: Reminder Service Implementation](#4-phase-3-reminder-service-implementation)
5. [Phase 4: Recurring Service Implementation](#5-phase-4-recurring-service-implementation)
6. [Phase 5: Infrastructure Setup](#6-phase-5-infrastructure-setup)
7. [Phase 6: Event Integration](#7-phase-6-event-integration)
8. [Phase 7: Testing Implementation](#8-phase-7-testing-implementation)
9. [Phase 8: Deployment](#9-phase-8-deployment)
10. [Code Templates](#10-code-templates)
11. [Common Patterns](#11-common-patterns)
12. [Troubleshooting Guide](#12-troubleshooting-guide)

---

## 1. Implementation Overview

### 1.1 Implementation Strategy

This guide provides **copy-paste ready code templates** and **step-by-step instructions** for implementing the Phase V platform. Follow the phases sequentially to build a production-ready system.

### 1.2 Implementation Timeline

```
Week 1-3:  Infrastructure Setup (Phase 1)
Week 4-6:  Task Service (Phase 2)
Week 7-8:  Reminder Service (Phase 3)
Week 9-10: Recurring Service (Phase 4)
Week 11-12: Event Integration (Phase 5)
Week 13-15: Testing (Phase 6)
Week 16-18: Deployment (Phase 7)
```

### 1.3 Prerequisites

Before starting implementation, ensure you have:

```bash
# Required Software
✅ Node.js 20 LTS
✅ npm 10+
✅ Docker Desktop
✅ Kubernetes (Docker Desktop or Kind)
✅ Dapr CLI
✅ Git

# Verify installations
node --version          # v20.x.x
npm --version           # 10.x.x
docker --version        # 4.x.x
kubectl version         # 1.29+
dapr --version          # 1.12+
```

---

## 2. Phase 1: Project Initialization

### 2.1 Initialize Root Package

```bash
# Navigate to project root
cd F:\phase_5

# Create root package.json (for development scripts)
cat > package.json << 'EOF'
{
  "name": "phase5-platform",
  "version": "1.0.0",
  "description": "Advanced Cloud-Native Task Management Platform",
  "private": true,
  "scripts": {
    "dev": "docker-compose up -d",
    "dev:stop": "docker-compose down",
    "dev:logs": "docker-compose logs -f",
    "build": "npm run build --workspaces",
    "test": "npm run test --workspaces",
    "lint": "npm run lint --workspaces",
    "clean": "npm run clean --workspaces"
  },
  "workspaces": [
    "services/*"
  ],
  "keywords": ["task-management", "microservices", "dapr", "kubernetes"],
  "author": "Phase5 Team",
  "license": "MIT"
}
EOF
```

### 2.2 Initialize Task Service

```bash
cd services/task-service

# Initialize npm package
npm init -y

# Install production dependencies
npm install express@4.18.2 \
  @dapr/dapr@3.4.0 \
  uuid@9.0.0 \
  zod@3.22.4 \
  winston@3.11.0 \
  cors@2.8.5 \
  helmet@7.1.0 \
  compression@1.7.4 \
  dotenv@16.3.1

# Install development dependencies
npm install -D typescript@5.3.3 \
  @types/node@20.10.5 \
  @types/express@4.17.21 \
  @types/uuid@9.0.7 \
  @types/cors@2.8.17 \
  @types/compression@1.7.5 \
  jest@29.7.0 \
  @types/jest@29.5.11 \
  ts-jest@29.1.1 \
  ts-node-dev@2.0.0 \
  eslint@8.56.0 \
  @typescript-eslint/parser@6.17.0 \
  @typescript-eslint/eslint-plugin@6.17.0 \
  supertest@6.3.3 \
  @types/supertest@6.0.2
```

### 2.3 Create TypeScript Configuration

```json
// services/task-service/tsconfig.json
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
    "sourceMap": true,
    "moduleResolution": "node",
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@config/*": ["src/config/*"],
      "@routes/*": ["src/routes/*"],
      "@controllers/*": ["src/controllers/*"],
      "@services/*": ["src/services/*"],
      "@repositories/*": ["src/repositories/*"],
      "@middleware/*": ["src/middleware/*"],
      "@validators/*": ["src/validators/*"],
      "@types/*": ["src/types/*"],
      "@events/*": ["src/events/*"],
      "@utils/*": ["src/utils/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "**/*.test.ts"]
}
```

### 2.4 Create Package.json Scripts

```json
// services/task-service/package.json (scripts section)
{
  "name": "task-service",
  "version": "1.0.0",
  "main": "dist/index.js",
  "scripts": {
    "start": "node dist/index.js",
    "dev": "ts-node-dev --respawn --transpile-only src/index.ts",
    "build": "tsc",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:integration": "jest --config jest.integration.config.js",
    "test:e2e": "jest --config jest.e2e.config.js",
    "lint": "eslint src/ --ext .ts",
    "lint:fix": "eslint src/ --ext .ts --fix",
    "clean": "rm -rf dist",
    "type-check": "tsc --noEmit"
  }
}
```

### 2.5 Create Dockerfile

```dockerfile
# services/task-service/Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY src/ ./src/

# Build TypeScript
RUN npm run build

# Production image
FROM node:20-alpine

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./

# Set ownership
RUN chown -R nodejs:nodejs /app

USER nodejs

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/healthz || exit 1

EXPOSE 3001

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
```

---

## 3. Phase 2: Task Service Implementation

### 3.1 Create Entry Point

```typescript
// services/task-service/src/index.ts
import express, { Application, Request, Response, NextFunction } from 'express';
import { DaprClient } from '@dapr/dapr';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { logger } from './utils/logger';
import { taskRoutes } from './routes/tasks.routes';
import { errorHandler } from './middleware/error.middleware';
import { authenticate } from './middleware/auth.middleware';

// Configuration
const app: Application = express();
const PORT = process.env.PORT || 3001;
const DAPR_HOST = process.env.DAPR_HTTP_HOST || '127.0.0.1';
const DAPR_PORT = process.env.DAPR_HTTP_PORT || '3500';
const APP_ID = process.env.DAPR_APP_ID || 'task-service';

// Initialize Dapr client
const daprClient = new DaprClient(DAPR_HOST, DAPR_PORT);

// Middleware
app.use(cors());
app.use(helmet());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  logger.info({
    method: req.method,
    path: req.path,
    ip: req.ip,
    timestamp: new Date().toISOString()
  }, 'Incoming request');
  next();
});

// Health endpoints
app.get('/healthz', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    service: APP_ID,
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

app.get('/readyz', async (req: Request, res: Response) => {
  try {
    // Check Dapr connectivity
    await daprClient.health.getIsHealthy();
    
    res.json({
      status: 'ready',
      service: APP_ID,
      timestamp: new Date().toISOString(),
      dependencies: {
        dapr: 'connected'
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'not ready',
      service: APP_ID,
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// Metrics endpoint
app.get('/metrics', (req: Request, res: Response) => {
  res.set('Content-Type', 'text/plain');
  res.send('# Prometheus metrics will be implemented in Phase 3');
});

// API Routes
app.use('/api/v1/tasks', authenticate, taskRoutes);

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    service: APP_ID,
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/healthz',
      ready: '/readyz',
      metrics: '/metrics',
      api: '/api/v1/tasks'
    }
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`
    }
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Start server
const server = app.listen(PORT, () => {
  logger.info({
    port: PORT,
    environment: process.env.NODE_ENV || 'development'
  }, `Task Service started on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

export { app, daprClient, server };
```

### 3.2 Create Logger Utility

```typescript
// services/task-service/src/utils/logger.ts
import winston from 'winston';

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'ISO8601' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

const prettyFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.simple()
);

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: process.env.LOG_FORMAT === 'pretty' ? prettyFormat : logFormat,
  defaultMeta: {
    service: 'task-service',
    version: '1.0.0'
  },
  transports: [
    new winston.transports.Console({
      stderrLevels: ['error', 'warn']
    })
  ]
});

// Create child logger with context
export function createLogger(context: string) {
  return logger.child({ context });
}
```

### 3.3 Create Types

```typescript
// services/task-service/src/types/task.types.ts
export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum TaskPriority {
  P0 = 0,  // Critical
  P1 = 1,  // High
  P2 = 2,  // Normal
  P3 = 3   // Low
}

export interface Task {
  // Identity
  id: string;
  userId: string;
  
  // Core Properties
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  
  // Time Tracking
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  deletedAt: string | null;
  
  // Organization
  tags: string[];
  parentTaskId: string | null;
  
  // Extensibility
  metadata: TaskMetadata;
}

export interface TaskMetadata {
  source?: 'manual' | 'import' | 'api' | 'recurring' | 'template';
  sourceId?: string;
  recurringPatternId?: string;
  instanceNumber?: number;
  customFields?: Record<string, any>;
  externalUrl?: string;
  externalId?: string;
  estimatedHours?: number;
  actualHours?: number;
  [key: string]: any;
}

export interface CreateTaskDTO {
  title: string;
  description?: string;
  priority?: number;
  dueDate?: string;
  tags?: string[];
  parentTaskId?: string;
  metadata?: Record<string, any>;
}

export interface UpdateTaskDTO {
  title?: string;
  description?: string | null;
  priority?: number;
  status?: TaskStatus;
  dueDate?: string | null;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface TaskFilters {
  status?: TaskStatus | TaskStatus[];
  priority?: number | number[];
  tags?: string[];
  anyTags?: string[];
  excludeTags?: string[];
  dueBefore?: string;
  dueAfter?: string;
  createdBefore?: string;
  createdAfter?: string;
  isOverdue?: boolean;
  hasNoDueDate?: boolean;
  hasSubTasks?: boolean;
  parentTaskId?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface TaskChange {
  field: string;
  oldValue: any;
  newValue: any;
}
```

### 3.4 Create Validators

```typescript
// services/task-service/src/validators/task.validator.ts
import { z } from 'zod';
import { CreateTaskDTO, UpdateTaskDTO } from '../types/task.types';

export const createTaskSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(255, 'Title must be less than 255 characters')
    .trim(),
  
  description: z
    .string()
    .max(5000, 'Description must be less than 5000 characters')
    .optional()
    .nullable(),
  
  priority: z
    .number()
    .int()
    .min(0)
    .max(3)
    .default(2)
    .optional(),
  
  dueDate: z
    .string()
    .datetime()
    .optional()
    .nullable()
    .refine(
      (date) => !date || new Date(date) > new Date(),
      'Due date must be in the future'
    ),
  
  tags: z
    .array(z.string().regex(/^[a-z0-9\-_]+$/, 'Invalid tag format'))
    .max(10, 'Maximum 10 tags allowed')
    .optional()
    .default([]),
  
  parentTaskId: z
    .string()
    .uuid()
    .optional()
    .nullable(),
  
  metadata: z
    .record(z.any())
    .optional()
    .default({})
});

export const updateTaskSchema = z.object({
  title: z
    .string()
    .min(1)
    .max(255)
    .optional(),
  
  description: z
    .string()
    .max(5000)
    .optional()
    .nullable(),
  
  priority: z
    .number()
    .int()
    .min(0)
    .max(3)
    .optional(),
  
  status: z
    .enum(['pending', 'in_progress', 'completed', 'cancelled'])
    .optional(),
  
  dueDate: z
    .string()
    .datetime()
    .optional()
    .nullable(),
  
  tags: z
    .array(z.string())
    .max(10)
    .optional()
});

// Validation functions
export function validateCreateTask(data: any): CreateTaskDTO {
  return createTaskSchema.parse(data);
}

export function validateUpdateTask(data: any): UpdateTaskDTO {
  return updateTaskSchema.parse(data);
}

export function validateTaskId(id: string): string {
  if (!id || !id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
    throw new Error('Invalid task ID format');
  }
  return id;
}
```

### 3.5 Create Repository

```typescript
// services/task-service/src/repositories/task.repository.ts
import { DaprClient } from '@dapr/dapr';
import { Task, CreateTaskDTO, UpdateTaskDTO, TaskFilters, TaskStatus } from '../types/task.types';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskRepository');

export class TaskRepository {
  private readonly STATE_STORE_NAME = 'state-store';
  private readonly TABLE_NAME = 'tasks';

  constructor(private daprClient: DaprClient) {}

  async findById(id: string): Promise<Task | null> {
    try {
      const query = `SELECT * FROM ${this.TABLE_NAME} WHERE id = $1 AND deleted_at IS NULL`;
      const result = await this.daprClient.state.query(this.STATE_STORE_NAME, [
        {
          sql: { query, params: [id] }
        }
      ]);
      return result.results[0] || null;
    } catch (error) {
      logger.error({ error: error.message, taskId: id }, 'Failed to find task');
      throw error;
    }
  }

  async findByUserId(userId: string, filters: TaskFilters): Promise<Task[]> {
    try {
      const conditions = ['user_id = $1', 'deleted_at IS NULL'];
      const values: any[] = [userId];
      let paramIndex = 2;

      // Apply filters
      if (filters.status) {
        const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
        conditions.push(`status = ANY($${paramIndex})`);
        values.push(statuses);
        paramIndex++;
      }

      if (filters.priority !== undefined) {
        const priorities = Array.isArray(filters.priority) ? filters.priority : [filters.priority];
        conditions.push(`priority = ANY($${paramIndex})`);
        values.push(priorities);
        paramIndex++;
      }

      if (filters.dueBefore) {
        conditions.push(`due_date <= $${paramIndex}`);
        values.push(filters.dueBefore);
        paramIndex++;
      }

      if (filters.dueAfter) {
        conditions.push(`due_date >= $${paramIndex}`);
        values.push(filters.dueAfter);
        paramIndex++;
      }

      if (filters.isOverdue) {
        conditions.push('due_date < NOW()');
        conditions.push("status NOT IN ('completed', 'cancelled')");
      }

      if (filters.hasNoDueDate) {
        conditions.push('due_date IS NULL');
      }

      const whereClause = conditions.join(' AND ');
      const orderBy = `ORDER BY ${filters.sort || 'created_at'} ${filters.order || 'DESC'}`;
      const limit = `LIMIT ${Math.min(filters.limit || 20, 100)}`;
      const offset = `OFFSET ${filters.offset || 0}`;

      const query = `
        SELECT * FROM ${this.TABLE_NAME}
        WHERE ${whereClause}
        ${orderBy}
        ${limit}
        ${offset}
      `;

      const result = await this.daprClient.state.query(this.STATE_STORE_NAME, [
        { sql: { query, params: values } }
      ]);

      return result.results;
    } catch (error) {
      logger.error({ error: error.message, userId }, 'Failed to find tasks by user');
      throw error;
    }
  }

  async create(dto: CreateTaskDTO): Promise<Task> {
    try {
      const { v4: uuidv4 } = await import('uuid');
      const taskId = uuidv4();
      const now = new Date().toISOString();

      const task: Task = {
        id: taskId,
        userId: dto.metadata?.userId || 'unknown',
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        status: TaskStatus.PENDING,
        priority: dto.priority ?? 2,
        dueDate: dto.dueDate || null,
        tags: (dto.tags || []).map(t => t.trim().toLowerCase()),
        parentTaskId: dto.parentTaskId || null,
        metadata: {
          source: 'manual',
          ...dto.metadata
        },
        createdAt: now,
        updatedAt: now,
        completedAt: null,
        deletedAt: null
      };

      const query = `
        INSERT INTO ${this.TABLE_NAME}
        (id, user_id, title, description, priority, status, due_date, tags, metadata, parent_task_id, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *
      `;

      const values = [
        task.id,
        task.userId,
        task.title,
        task.description,
        task.priority,
        task.status,
        task.dueDate,
        task.tags,
        task.metadata,
        task.parentTaskId,
        task.createdAt,
        task.updatedAt
      ];

      await this.daprClient.state.execute(this.STATE_STORE_NAME, {
        operation: 'transaction',
        requests: [{
          operation: 'upsert',
          key: task.id,
          value: task,
          metadata: {
            sql: query,
            params: JSON.stringify(values)
          }
        }]
      });

      logger.info({ taskId, title: task.title }, 'Task created');
      return task;
    } catch (error) {
      logger.error({ error: error.message, dto }, 'Failed to create task');
      throw error;
    }
  }

  async update(id: string, updates: UpdateTaskDTO): Promise<Task | null> {
    try {
      const existingTask = await this.findById(id);
      if (!existingTask) {
        return null;
      }

      const updatedTask: Task = {
        ...existingTask,
        ...updates,
        updatedAt: new Date().toISOString()
      };

      // Save updated task
      await this.daprClient.state.save(this.STATE_STORE_NAME, [
        { key: id, value: updatedTask }
      ]);

      logger.info({ taskId: id, updates: Object.keys(updates) }, 'Task updated');
      return updatedTask;
    } catch (error) {
      logger.error({ error: error.message, taskId: id }, 'Failed to update task');
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const task = await this.findById(id);
      if (!task) {
        throw new Error('Task not found');
      }

      // Soft delete
      await this.update(id, {
        deletedAt: new Date().toISOString()
      } as any);

      logger.info({ taskId: id }, 'Task deleted');
    } catch (error) {
      logger.error({ error: error.message, taskId: id }, 'Failed to delete task');
      throw error;
    }
  }

  async complete(id: string): Promise<Task | null> {
    try {
      return await this.update(id, {
        status: TaskStatus.COMPLETED,
        completedAt: new Date().toISOString()
      } as any);
    } catch (error) {
      logger.error({ error: error.message, taskId: id }, 'Failed to complete task');
      throw error;
    }
  }
}
```

### 3.6 Create Controller

```typescript
// services/task-service/src/controllers/tasks.controller.ts
import { Request, Response, NextFunction } from 'express';
import { TaskRepository } from '../repositories/task.repository';
import { TaskEventPublisher } from '../events/task.event.publisher';
import { CreateTaskDTO, UpdateTaskDTO, TaskFilters } from '../types/task.types';
import { validateCreateTask, validateUpdateTask, validateTaskId } from '../validators/task.validator';
import { createLogger } from '../utils/logger';

const logger = createLogger('TasksController');

export class TasksController {
  constructor(
    private repository: TaskRepository,
    private eventPublisher: TaskEventPublisher
  ) {}

  async createTask(req: Request, res: Response, next: NextFunction) {
    try {
      // Validate request body
      const dto: CreateTaskDTO = validateCreateTask(req.body);
      dto.metadata = { ...dto.metadata, userId: req.user.id };

      logger.info({ title: dto.title, userId: req.user.id }, 'Creating task');

      // Create task
      const task = await this.repository.create(dto);

      // Publish event
      await this.eventPublisher.publishTaskCreated(task);

      logger.info({ taskId: task.id }, 'Task created successfully');
      res.status(201).json(task);
    } catch (error) {
      next(error);
    }
  }

  async listTasks(req: Request, res: Response, next: NextFunction) {
    try {
      const filters: TaskFilters = {
        status: req.query.status as any,
        priority: req.query.priority ? 
          (Array.isArray(req.query.priority) ? 
            req.query.priority.map(Number) : 
            [Number(req.query.priority)]) : undefined,
        tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
        dueBefore: req.query.dueBefore as string,
        dueAfter: req.query.dueAfter as string,
        isOverdue: req.query.isOverdue === 'true',
        hasNoDueDate: req.query.hasNoDueDate === 'true',
        sort: req.query.sort as string || 'created_at',
        order: (req.query.order as 'asc' | 'desc') || 'desc',
        limit: Math.min(Number(req.query.limit) || 20, 100),
        offset: Number(req.query.offset) || 0
      };

      const [tasks, total] = await Promise.all([
        this.repository.findByUserId(req.user.id, filters),
        this.repository.countByUserId(req.user.id, filters)
      ]);

      res.json({
        tasks,
        total,
        limit: filters.limit,
        offset: filters.offset,
        hasMore: filters.offset + tasks.length < total
      });
    } catch (error) {
      next(error);
    }
  }

  async getTask(req: Request, res: Response, next: NextFunction) {
    try {
      const taskId = validateTaskId(req.params.id);
      const task = await this.repository.findById(taskId);

      if (!task) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Task not found' }
        });
      }

      // Check ownership
      if (task.userId !== req.user.id) {
        return res.status(403).json({
          error: { code: 'FORBIDDEN', message: 'Access denied' }
        });
      }

      res.json(task);
    } catch (error) {
      next(error);
    }
  }

  async updateTask(req: Request, res: Response, next: NextFunction) {
    try {
      const taskId = validateTaskId(req.params.id);
      const updates: UpdateTaskDTO = validateUpdateTask(req.body);

      const task = await this.repository.update(taskId, updates);

      if (!task) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Task not found' }
        });
      }

      // Publish event
      const changes = this.getChanges(task, req.body);
      if (changes.length > 0) {
        await this.eventPublisher.publishTaskUpdated(task, changes);
      }

      res.json(task);
    } catch (error) {
      next(error);
    }
  }

  async deleteTask(req: Request, res: Response, next: NextFunction) {
    try {
      const taskId = validateTaskId(req.params.id);
      await this.repository.delete(taskId);

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  async completeTask(req: Request, res: Response, next: NextFunction) {
    try {
      const taskId = validateTaskId(req.params.id);
      const task = await this.repository.complete(taskId);

      if (!task) {
        return res.status(404).json({
          error: { code: 'NOT_FOUND', message: 'Task not found' }
        });
      }

      await this.eventPublisher.publishTaskCompleted(task);

      res.json(task);
    } catch (error) {
      next(error);
    }
  }

  private getChanges(task: any, updates: any): any[] {
    const changes: any[] = [];
    const fields = ['title', 'description', 'priority', 'status', 'dueDate', 'tags'];
    
    for (const field of fields) {
      if (updates[field] !== undefined && updates[field] !== task[field]) {
        changes.push({
          field,
          oldValue: task[field],
          newValue: updates[field]
        });
      }
    }
    
    return changes;
  }
}
```

### 3.7 Create Routes

```typescript
// services/task-service/src/routes/tasks.routes.ts
import { Router } from 'express';
import { TasksController } from '../controllers/tasks.controller';
import { TaskRepository } from '../repositories/task.repository';
import { TaskEventPublisher } from '../events/task.event.publisher';
import { DaprClient } from '@dapr/dapr';

export function taskRoutes(daprClient: DaprClient): Router {
  const router = Router();
  const repository = new TaskRepository(daprClient);
  const eventPublisher = new TaskEventPublisher(daprClient);
  const controller = new TasksController(repository, eventPublisher);

  // POST /tasks - Create task
  router.post('/', (req, res, next) => controller.createTask(req, res, next));

  // GET /tasks - List tasks
  router.get('/', (req, res, next) => controller.listTasks(req, res, next));

  // GET /tasks/:id - Get task
  router.get('/:id', (req, res, next) => controller.getTask(req, res, next));

  // PUT /tasks/:id - Update task
  router.put('/:id', (req, res, next) => controller.updateTask(req, res, next));

  // DELETE /tasks/:id - Delete task
  router.delete('/:id', (req, res, next) => controller.deleteTask(req, res, next));

  // POST /tasks/:id/complete - Mark complete
  router.post('/:id/complete', (req, res, next) => controller.completeTask(req, res, next));

  return router;
}
```

### 3.8 Create Event Publisher

```typescript
// services/task-service/src/events/task.event.publisher.ts
import { DaprClient } from '@dapr/dapr';
import { Task, TaskChange } from '../types/task.types';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskEventPublisher');

export class TaskEventPublisher {
  private readonly PUBSUB_NAME = 'pubsub';
  private readonly TOPIC = 'task-events';

  constructor(private daprClient: DaprClient) {}

  async publishTaskCreated(task: Task): Promise<void> {
    try {
      const event = {
        specversion: '1.0',
        id: this.generateId(),
        type: 'task.created',
        source: 'task-service',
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
      logger.info({ taskId: task.id, eventType: 'task.created' }, 'Event published');
    } catch (error) {
      logger.error({ error: error.message, taskId: task.id }, 'Failed to publish event');
      throw error;
    }
  }

  async publishTaskUpdated(task: Task, changes: TaskChange[]): Promise<void> {
    try {
      const event = {
        specversion: '1.0',
        id: this.generateId(),
        type: 'task.updated',
        source: 'task-service',
        time: new Date().toISOString(),
        datacontenttype: 'application/json',
        data: {
          task_id: task.id,
          changes: changes.map(c => ({
            field: c.field,
            old_value: c.oldValue,
            new_value: c.newValue
          })),
          updated_at: task.updatedAt,
          user_id: task.userId
        }
      };

      await this.daprClient.pubsub.publish(this.PUBSUB_NAME, this.TOPIC, event);
      logger.info({ taskId: task.id, eventType: 'task.updated' }, 'Event published');
    } catch (error) {
      logger.error({ error: error.message, taskId: task.id }, 'Failed to publish event');
      throw error;
    }
  }

  async publishTaskDeleted(task: Task): Promise<void> {
    try {
      const event = {
        specversion: '1.0',
        id: this.generateId(),
        type: 'task.deleted',
        source: 'task-service',
        time: new Date().toISOString(),
        datacontenttype: 'application/json',
        data: {
          task_id: task.id,
          deleted_at: task.deletedAt,
          user_id: task.userId,
          was_completed: task.status === 'completed'
        }
      };

      await this.daprClient.pubsub.publish(this.PUBSUB_NAME, this.TOPIC, event);
      logger.info({ taskId: task.id, eventType: 'task.deleted' }, 'Event published');
    } catch (error) {
      logger.error({ error: error.message, taskId: task.id }, 'Failed to publish event');
      throw error;
    }
  }

  async publishTaskCompleted(task: Task): Promise<void> {
    try {
      const completedAt = new Date(task.completedAt || Date.now());
      const createdAt = new Date(task.createdAt);
      const timeToComplete = completedAt.getTime() - createdAt.getTime();

      const event = {
        specversion: '1.0',
        id: this.generateId(),
        type: 'task.completed',
        source: 'task-service',
        time: new Date().toISOString(),
        datacontenttype: 'application/json',
        data: {
          task_id: task.id,
          completed_at: task.completedAt,
          user_id: task.userId,
          time_to_complete_ms: timeToComplete
        }
      };

      await this.daprClient.pubsub.publish(this.PUBSUB_NAME, this.TOPIC, event);
      logger.info({ taskId: task.id, eventType: 'task.completed' }, 'Event published');
    } catch (error) {
      logger.error({ error: error.message, taskId: task.id }, 'Failed to publish event');
      throw error;
    }
  }

  async publishTaskPriorityChanged(task: Task, oldPriority: number): Promise<void> {
    try {
      const event = {
        specversion: '1.0',
        id: this.generateId(),
        type: 'task.priority_changed',
        source: 'task-service',
        time: new Date().toISOString(),
        datacontenttype: 'application/json',
        data: {
          task_id: task.id,
          old_priority: oldPriority,
          new_priority: task.priority,
          changed_at: task.updatedAt,
          user_id: task.userId,
          reason: 'manual'
        }
      };

      await this.daprClient.pubsub.publish(this.PUBSUB_NAME, this.TOPIC, event);
      logger.info({ taskId: task.id, eventType: 'task.priority_changed' }, 'Event published');
    } catch (error) {
      logger.error({ error: error.message, taskId: task.id }, 'Failed to publish event');
      throw error;
    }
  }

  private generateId(): string {
    const { v4: uuidv4 } = require('uuid');
    return uuidv4();
  }
}
```

### 3.9 Create Middleware

```typescript
// services/task-service/src/middleware/error.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { createLogger } from '../utils/logger';

const logger = createLogger('ErrorHandler');

export class AppError extends Error {
  constructor(
    public code: string,
    public statusCode: number,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Log error
  logger.error({
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  }, 'Error occurred');

  // Handle AppError
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details
      }
    });
  }

  // Handle validation errors
  if (err.name === 'ZodError') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.errors.map((e: any) => ({
          field: e.path.join('.'),
          message: e.message
        }))
      }
    });
  }

  // Handle generic errors
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production' 
        ? 'An unexpected error occurred' 
        : err.message
    }
  });
}

// Helper functions to create common errors
export function createValidationError(message: string, details?: any) {
  return new AppError('VALIDATION_ERROR', 400, message, details);
}

export function createNotFoundError(resource: string, id: string) {
  return new AppError('NOT_FOUND', 404, `${resource} with id ${id} not found`);
}

export function createForbiddenError(message = 'Access denied') {
  return new AppError('FORBIDDEN', 403, message);
}
```

```typescript
// services/task-service/src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthMiddleware');

export interface User {
  id: string;
  email: string;
  roles: string[];
}

declare global {
  namespace Express {
    interface Request {
      user: User;
    }
  }
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or invalid authorization header'
        }
      });
      return;
    }

    const token = authHeader.substring(7);

    // For development - mock authentication
    // TODO: Implement real JWT validation
    if (process.env.NODE_ENV === 'development' && token === 'dev-token') {
      req.user = {
        id: 'dev-user-id',
        email: 'dev@example.com',
        roles: ['user']
      };
      next();
      return;
    }

    // TODO: Implement JWT validation
    // const decoded = await verifyToken(token);
    // req.user = {
    //   id: decoded.sub,
    //   email: decoded.email,
    //   roles: decoded.roles || []
    // };

    logger.warn('JWT validation not implemented');
    res.status(501).json({
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'JWT validation not yet implemented'
      }
    });
  } catch (error) {
    logger.error({ error: error.message }, 'Authentication failed');
    res.status(401).json({
      error: {
        code: 'AUTHENTICATION_FAILED',
        message: 'Authentication failed'
      }
    });
  }
}
```

---

## 4. Phase 3: Reminder Service Implementation

*(Similar structure to Task Service - implement following the same patterns)*

### 4.1 Key Files to Create

```
services/reminder-service/src/
├── index.ts                      # Entry point
├── routes/
│   └── reminders.routes.ts
├── controllers/
│   └── reminders.controller.ts
├── services/
│   └── reminders.service.ts
├── repositories/
│   └── reminders.repository.ts
├── schedulers/
│   └── reminder.scheduler.ts    # Cron-based scheduler
├── events/
│   └── reminder.event.publisher.ts
├── subscribers/
│   └── task.event.subscriber.ts # Subscribe to task events
├── middleware/
│   ├── auth.middleware.ts
│   └── error.middleware.ts
├── validators/
│   └── reminder.validator.ts
├── types/
│   └── reminder.types.ts
├── utils/
│   └── logger.ts
└── config/
    └── index.ts
```

---

## 5. Phase 4: Recurring Service Implementation

*(Similar structure - focus on recurrence pattern engine)*

### 5.1 Key Files to Create

```
services/recurring-service/src/
├── index.ts
├── routes/
│   └── recurring.routes.ts
├── controllers/
│   └── recurring.controller.ts
├── services/
│   └── recurring.service.ts
├── repositories/
│   └── recurring.repository.ts
├── engines/
│   ├── pattern.engine.ts        # Recurrence pattern logic
│   └── instance.engine.ts       # Instance generation
├── events/
│   └── recurring.event.publisher.ts
├── subscribers/
│   └── task.event.subscriber.ts
└── ... (same structure as other services)
```

---

## 6. Phase 5: Infrastructure Setup

### 6.1 Create Docker Compose

```yaml
# docker-compose.yml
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

  # Task Service
  task-service:
    build:
      context: ./services/task-service
      dockerfile: Dockerfile
    container_name: phase5-task-service
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=development
      - PORT=3001
      - DAPR_HTTP_HOST=dapr_placement
      - DAPR_HTTP_PORT=3500
    depends_on:
      - postgres
      - redis
      - dapr_placement
    volumes:
      - ./services/task-service/src:/app/src
      - ./components:/components
    command: npm run dev

  # Reminder Service
  reminder-service:
    build:
      context: ./services/reminder-service
      dockerfile: Dockerfile
    container_name: phase5-reminder-service
    ports:
      - "3002:3002"
    environment:
      - NODE_ENV=development
      - PORT=3002
      - DAPR_HTTP_HOST=dapr_placement
      - DAPR_HTTP_PORT=3500
    depends_on:
      - postgres
      - redis
      - dapr_placement
    volumes:
      - ./services/reminder-service/src:/app/src
      - ./components:/components

  # Recurring Service
  recurring-service:
    build:
      context: ./services/recurring-service
      dockerfile: Dockerfile
    container_name: phase5-recurring-service
    ports:
      - "3003:3003"
    environment:
      - NODE_ENV=development
      - PORT=3003
      - DAPR_HTTP_HOST=dapr_placement
      - DAPR_HTTP_PORT=3500
    depends_on:
      - postgres
      - redis
      - dapr_placement
    volumes:
      - ./services/recurring-service/src:/app/src
      - ./components:/components

volumes:
  postgres_data:
  redis_data:
```

### 6.2 Create Dapr Components

```yaml
# components/pubsub.yaml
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
    value: "redis:6379"
  - name: consumerID
    value: "{app-id}"
  - name: enableTLS
    value: "false"
---
# components/state-store.yaml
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
    value: "host=postgres port=5432 user=admin password=password dbname=phase5 sslmode=disable"
  - name: maxOpenConns
    value: "20"
  - name: maxIdleConns
    value: "5"
---
# components/subscriptions.yaml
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
---
apiVersion: dapr.io/v1alpha1
kind: Subscription
metadata:
  name: recurring-task-subscription
  namespace: phase5
spec:
  topic: task-events
  route: /events/tasks
  pubsubname: pubsub
  scopes:
    - recurring-service
```

---

## 7. Phase 6: Event Integration

*(Implement event subscribers in Reminder and Recurring services)*

---

## 8. Phase 7: Testing Implementation

### 8.1 Create Jest Configuration

```javascript
// services/task-service/jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest'
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
    '^@routes/(.*)$': '<rootDir>/src/routes/$1',
    '^@controllers/(.*)$': '<rootDir>/src/controllers/$1',
    '^@services/(.*)$': '<rootDir>/src/services/$1',
    '^@repositories/(.*)$': '<rootDir>/src/repositories/$1',
    '^@middleware/(.*)$': '<rootDir>/src/middleware/$1',
    '^@validators/(.*)$': '<rootDir>/src/validators/$1',
    '^@types/(.*)$': '<rootDir>/src/types/$1',
    '^@events/(.*)$': '<rootDir>/src/events/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1'
  }
};
```

### 8.2 Create Unit Test Example

```typescript
// services/task-service/tests/unit/task.service.test.ts
import { TaskService } from '../../src/services/task.service';
import { TaskRepository } from '../../src/repositories/task.repository';
import { TaskEventPublisher } from '../../src/events/task.event.publisher';
import { TaskStatus, TaskPriority } from '../../src/types/task.types';

describe('TaskService', () => {
  let taskService: TaskService;
  let mockRepository: jest.Mocked<TaskRepository>;
  let mockEventPublisher: jest.Mocked<TaskEventPublisher>;

  beforeEach(() => {
    mockRepository = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      complete: jest.fn()
    } as any;

    mockEventPublisher = {
      publishTaskCreated: jest.fn(),
      publishTaskUpdated: jest.fn(),
      publishTaskDeleted: jest.fn(),
      publishTaskCompleted: jest.fn()
    } as any;

    taskService = new TaskService(mockRepository, mockEventPublisher);
  });

  describe('createTask', () => {
    it('should create a task successfully', async () => {
      const taskData = {
        title: 'Test Task',
        priority: 1,
        userId: 'user-123'
      };

      const createdTask = {
        id: 'task-123',
        ...taskData,
        status: TaskStatus.PENDING,
        createdAt: new Date().toISOString()
      };

      mockRepository.create.mockResolvedValue(createdTask);

      const result = await taskService.createTask(taskData);

      expect(result).toEqual(createdTask);
      expect(mockRepository.create).toHaveBeenCalledWith(taskData);
      expect(mockEventPublisher.publishTaskCreated).toHaveBeenCalledWith(createdTask);
    });
  });
});
```

---

## 10. Code Templates

*(Complete templates for all major components provided in sections above)*

---

## 11. Common Patterns

### 11.1 Repository Pattern

```typescript
// Standard repository structure
export class EntityRepository {
  private readonly TABLE_NAME: string;
  private readonly STATE_STORE_NAME: string;

  constructor(private daprClient: DaprClient) {
    this.STATE_STORE_NAME = 'state-store';
  }

  async findById(id: string): Promise<Entity | null> {
    // Implementation
  }

  async findAll(filters: Filters): Promise<Entity[]> {
    // Implementation
  }

  async create(dto: CreateDTO): Promise<Entity> {
    // Implementation
  }

  async update(id: string, updates: UpdateDTO): Promise<Entity | null> {
    // Implementation
  }

  async delete(id: string): Promise<void> {
    // Implementation
  }
}
```

### 11.2 Controller Pattern

```typescript
// Standard controller structure
export class EntityController {
  constructor(
    private repository: EntityRepository,
    private eventPublisher: EntityEventPublisher
  ) {}

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const dto = validateCreate(req.body);
      const entity = await this.repository.create(dto);
      await this.eventPublisher.publishCreated(entity);
      res.status(201).json(entity);
    } catch (error) {
      next(error);
    }
  }

  // ... other methods
}
```

### 11.3 Event Publisher Pattern

```typescript
// Standard event publisher structure
export class EntityEventPublisher {
  private readonly PUBSUB_NAME = 'pubsub';
  private readonly TOPIC = 'entity-events';

  constructor(private daprClient: DaprClient) {}

  async publishEvent(type: string, data: any): Promise<void> {
    const event = {
      specversion: '1.0',
      id: this.generateId(),
      type,
      source: 'service-name',
      time: new Date().toISOString(),
      datacontenttype: 'application/json',
      data
    };

    await this.daprClient.pubsub.publish(this.PUBSUB_NAME, this.TOPIC, event);
  }
}
```

---

## 12. Troubleshooting Guide

### Common Issues and Solutions

#### Issue 1: Dapr Connection Failed

```
Error: Failed to connect to Dapr sidecar
```

**Solution:**
```bash
# Check Dapr is running
dapr ps

# Restart Dapr
dapr stop --app-id task-service
dapr run --app-id task-service --app-port 3001 --dapr-http-port 3500 npm run dev
```

#### Issue 2: Database Connection Error

```
Error: Connection refused to postgres:5432
```

**Solution:**
```bash
# Check PostgreSQL is running
docker-compose ps postgres

# View logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

#### Issue 3: TypeScript Compilation Errors

```
error TS2307: Cannot find module '@/types/task.types'
```

**Solution:**
```bash
# Clear cache and rebuild
rm -rf dist node_modules/.cache
npm run build
```

#### Issue 4: Port Already in Use

```
Error: Port 3001 is already in use
```

**Solution:**
```bash
# Find process using port
lsof -i :3001

# Kill process
kill -9 <PID>

# Or change port
export PORT=3011
```

---

**END OF IMPLEMENTATION GUIDE**

*Ready to code! Follow the phases sequentially and use the templates provided.*

*Last Updated: February 19, 2026*


---

## 13. Part B: Local Deployment Implementation (Minikube + Dapr)

### 13.1 Overview

This section provides implementation-ready instructions for deploying Phase V locally using Minikube and full Dapr sidecar integration. All code templates and commands are copy-paste ready.

### 13.2 Implementation Prerequisites

```bash
# Install required tools (Windows PowerShell as Administrator)
winget install Docker.DockerDesktop
winget install minikube
winget install kubectl
winget install dapr.cli
winget install Helm.Helm

# Verify installations
docker --version          # Expected: 24.x.x
minikube version          # Expected: v1.32.0+
kubectl version --client  # Expected: v1.28.0+
dapr --version            # Expected: 1.12.0+
helm version              # Expected: v3.13.x+
```

---

### 13.3 Step 1: Initialize Kubernetes Cluster

#### 1.1 Start Minikube

```bash
#!/bin/bash
# Start Minikube with production-like resources

minikube start \
  --cpus=4 \
  --memory=8192 \
  --disk-size=40gb \
  --driver=docker \
  --container-runtime=docker \
  --kubernetes-version=v1.28.0 \
  --namespace=phase5

# Expected output:
# ✅ Done! kubectl is now configured to use the "minikube" cluster
```

#### 1.2 Enable Required Addons

```bash
# Enable metrics and ingress
minikube addons enable metrics-server
minikube addons enable ingress
minikube addons enable dashboard

# Verify addons
minikube addons list | grep -E "enabled"
```

#### 1.3 Verify Cluster Access

```bash
# Check cluster connectivity
kubectl cluster-info

# Expected:
# Kubernetes control plane is running at https://...

# View nodes
kubectl get nodes

# Expected:
# NAME       STATUS   ROLES           AGE   VERSION
# minikube   Ready    control-plane   1m    v1.28.0
```

---

### 13.4 Step 2: Initialize Dapr

#### 2.1 Install Dapr on Kubernetes

```bash
# Initialize Dapr
dapr init -k

# Expected:
# ✅ Success! Dapr has been initialized to kubernetes
```

#### 2.2 Verify Dapr Installation

```bash
# Check Dapr control plane status
dapr status -k

# Expected output:
# NAME                   NAMESPACE    HEALTHY  STATUS   REPLICAS
# dapr-placement-server  default      True     Running  1
# dapr-operator          default      True     Running  1
# dapr-sidecar-injector  default      True     Running  1
# dapr-sentry            default      True     Running  1
# dapr-dashboard         default      True     Running  1
```

#### 2.3 Verify Dapr CRDs

```bash
# List Dapr Custom Resource Definitions
kubectl get crds | grep dapr.io

# Expected:
# components.dapr.io
# configurations.dapr.io
# subscriptions.dapr.io
```

---

### 13.5 Step 3: Create Namespace and Secrets

#### 3.1 Create Phase 5 Namespace

```bash
# Create namespace
kubectl create namespace phase5

# Label for Dapr
kubectl label namespace phase5 dapr.io/enabled=true

# Set as default namespace
kubectl config set-context --current --namespace=phase5

# Verify
kubectl get namespace phase5
```

#### 3.2 Create Kubernetes Secrets

```yaml
# infrastructure/dapr/secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: phase5-secrets
  namespace: phase5
type: Opaque
stringData:
  database-url: "postgresql://admin:password@postgres.phase5.svc.cluster.local:5432/phase5"
  jwt-secret: "production-secret-key-change-in-production"
  redis-password: ""
---
apiVersion: v1
kind: Secret
metadata:
  name: postgres-secret
  namespace: phase5
type: Opaque
stringData:
  connectionString: "postgresql://admin:password@postgres.phase5.svc.cluster.local:5432/phase5"
  username: "admin"
  password: "password"
---
apiVersion: v1
kind: Secret
metadata:
  name: redis-secret
  namespace: phase5
type: Opaque
stringData:
  password: ""
```

**Apply Secrets:**
```bash
kubectl apply -f infrastructure/dapr/secrets.yaml

# Verify
kubectl get secrets -n phase5
```

---

### 13.6 Step 4: Deploy Infrastructure Services

#### 4.1 Deploy Redis StatefulSet

```yaml
# infrastructure/k8s/infrastructure/redis-statefulset.yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: redis
  namespace: phase5
  labels:
    app: redis
spec:
  serviceName: redis
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        ports:
        - containerPort: 6379
        volumeMounts:
        - name: redis-data
          mountPath: /data
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          exec:
            command:
            - redis-cli
            - ping
          initialDelaySeconds: 30
          periodSeconds: 10
  volumeClaimTemplates:
  - metadata:
      name: redis-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 1Gi
```

**Apply Redis:**
```bash
kubectl apply -f infrastructure/k8s/infrastructure/redis-statefulset.yaml

# Wait for Redis
kubectl wait --for=condition=Ready pod/redis-0 -n phase5 --timeout=300s

# Test Redis
kubectl run redis-test --image=redis:7-alpine -n phase5 --rm -it -- redis-cli -h redis-master ping
# Expected: PONG
```

#### 4.2 Deploy PostgreSQL StatefulSet

```yaml
# infrastructure/k8s/infrastructure/postgres-statefulset.yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: phase5
  labels:
    app: postgres
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        ports:
        - containerPort: 5432
        env:
        - name: POSTGRES_USER
          valueFrom:
            secretKeyRef:
              name: postgres-secret
              key: username
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: postgres-secret
              key: password
        - name: POSTGRES_DB
          value: "phase5"
        volumeMounts:
        - name: postgres-data
          mountPath: /var/lib/postgresql/data
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "500m"
  volumeClaimTemplates:
  - metadata:
      name: postgres-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 5Gi
```

**Apply PostgreSQL:**
```bash
kubectl apply -f infrastructure/k8s/infrastructure/postgres-statefulset.yaml

# Wait for PostgreSQL
kubectl wait --for=condition=Ready pod/postgres-0 -n phase5 --timeout=300s

# Initialize database
kubectl apply -f database/init.sql
```

#### 4.3 Deploy Redpanda (Kafka-Compatible)

```yaml
# infrastructure/k8s/infrastructure/redpanda-statefulset.yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: redpanda
  namespace: phase5
  labels:
    app: redpanda
spec:
  serviceName: redpanda
  replicas: 1
  selector:
    matchLabels:
      app: redpanda
  template:
    metadata:
      labels:
        app: redpanda
    spec:
      containers:
      - name: redpanda
        image: docker.redpanda.com/redpandadata/redpanda:v23.3.6
        command:
        - redpanda
        - start
        - --overprovisioned
        - --smp
        - '1'
        - --reserve-memory
        - 0M
        - --node-id
        - '0'
        - --kafka-addr
        - PLAINTEXT://0.0.0.0:29092
        ports:
        - containerPort: 9092
          name: kafka
        - containerPort: 9644
          name: admin
        volumeMounts:
        - name: redpanda-data
          mountPath: /var/lib/redpanda/data
        resources:
          requests:
            memory: "512Mi"
            cpu: "200m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
  volumeClaimTemplates:
  - metadata:
      name: redpanda-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 10Gi
```

**Apply Redpanda:**
```bash
kubectl apply -f infrastructure/k8s/infrastructure/redpanda-statefulset.yaml

# Wait for Redpanda
kubectl wait --for=condition=Ready pod/redpanda-0 -n phase5 --timeout=300s
```

---

### 13.7 Step 5: Configure Dapr Components

#### 5.1 Deploy Pub/Sub Component

```yaml
# infrastructure/dapr/pubsub.yaml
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
    value: "redis-master.phase5.svc.cluster.local:6379"
  - name: redisPassword
    secretKeyRef:
      name: redis-secret
      key: password
      optional: "true"
  - name: redisType
    value: "redis"
```

**Apply Pub/Sub:**
```bash
kubectl apply -f infrastructure/dapr/pubsub.yaml
kubectl get components pubsub -n phase5
```

#### 5.2 Deploy State Store Component

```yaml
# infrastructure/dapr/statestore.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: statestore
  namespace: phase5
spec:
  type: state.postgresql
  version: v1
  metadata:
  - name: connectionString
    secretKeyRef:
      name: postgres-secret
      key: connectionString
  - name: maxOpenConns
    value: "20"
  - name: maxIdleConns
    value: "5"
  - name: connMaxLifetime
    value: "5m"
  - name: tableName
    value: "phase5_state"
```

**Apply State Store:**
```bash
kubectl apply -f infrastructure/dapr/statestore.yaml
kubectl get components statestore -n phase5
```

#### 5.3 Deploy Cron Binding

```yaml
# infrastructure/dapr/cron-binding.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: cron-trigger
  namespace: phase5
spec:
  type: bindings.cron
  version: v1
  metadata:
  - name: schedule
    value: "@every 1m"
  - name: direction
    value: "input"
```

**Apply Cron Binding:**
```bash
kubectl apply -f infrastructure/dapr/cron-binding.yaml
kubectl get components cron-trigger -n phase5
```

#### 5.4 Deploy Event Subscriptions

```yaml
# infrastructure/dapr/subscriptions.yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: task-events-sub
  namespace: phase5
spec:
  pubsubname: pubsub
  topic: task.events
  route: /notifications
  scopes:
    - notification-service
---
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: reminder-events-sub
  namespace: phase5
spec:
  pubsubname: pubsub
  topic: reminders
  route: /reminders
  scopes:
    - notification-service
    - recurring-service
---
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: websocket-broadcast-sub
  namespace: phase5
spec:
  pubsubname: pubsub
  topic: broadcast
  route: /broadcast
  scopes:
    - websocket-service
```

**Apply Subscriptions:**
```bash
kubectl apply -f infrastructure/dapr/subscriptions.yaml
kubectl get subscriptions -n phase5
```

---

### 13.8 Step 6: Build and Deploy Services

#### 6.1 Build Service Docker Images

```bash
#!/bin/bash
# Build all service images

SERVICES=("backend" "notification-service" "websocket-service" "recurring-service")

for service in "${SERVICES[@]}"; do
  echo "Building $service..."
  cd "services/$service"
  
  # Build image
  docker build -t phase5/$service:latest .
  
  # Load to Minikube
  minikube image load phase5/$service:latest
  
  cd ../..
done

# Verify images
minikube image list | grep phase5
```

#### 6.2 Deploy Backend Service

```yaml
# infrastructure/k8s/deployments/backend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend
  namespace: phase5
  labels:
    app: backend
    version: v1
spec:
  replicas: 3
  selector:
    matchLabels:
      app: backend
  template:
    metadata:
      labels:
        app: backend
        version: v1
      annotations:
        dapr.io/enabled: "true"
        dapr.io/app-id: "backend"
        dapr.io/app-port: "3001"
        dapr.io/enabled-metrics: "true"
        dapr.io/metrics-port: "9090"
    spec:
      containers:
      - name: backend
        image: phase5/backend:latest
        imagePullPolicy: IfNotPresent
        ports:
        - containerPort: 3001
          name: http
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "3001"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: phase5-secrets
              key: database-url
        - name: REDIS_URL
          value: "redis://redis-master.phase5.svc.cluster.local:6379"
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3001
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /readyz
            port: 3001
          initialDelaySeconds: 5
          periodSeconds: 5
```

**Apply Backend:**
```bash
kubectl apply -f infrastructure/k8s/deployments/backend-deployment.yaml
kubectl apply -f infrastructure/k8s/services/backend-service.yaml
```

#### 6.3 Deploy All Services

```bash
# Deploy all services at once
kubectl apply -f infrastructure/k8s/deployments/
kubectl apply -f infrastructure/k8s/services/

# Wait for all deployments
kubectl wait --for=condition=available deployment --all -n phase5 --timeout=300s

# Verify deployments
kubectl get deployments -n phase5
kubectl get pods -n phase5

# Expected: All pods Running with 2/2 containers (app + Dapr sidecar)
```

---

### 13.9 Step 7: Configure Ingress

#### 7.1 Apply Ingress Configuration

```yaml
# infrastructure/k8s/ingress/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: phase5-ingress
  namespace: phase5
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
    nginx.ingress.kubernetes.io/ssl-redirect: "false"
    nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"
    nginx.ingress.kubernetes.io/proxy-send-timeout: "3600"
    nginx.ingress.kubernetes.io/websocket-services: "websocket-service"
spec:
  ingressClassName: nginx
  rules:
  - host: phase5.local
    http:
      paths:
      - path: /api/v1/tasks
        pathType: Prefix
        backend:
          service:
            name: backend
            port:
              number: 80
      - path: /api/v1/notifications
        pathType: Prefix
        backend:
          service:
            name: notification-service
            port:
              number: 80
      - path: /ws
        pathType: Prefix
        backend:
          service:
            name: websocket-service
            port:
              number: 3005
      - path: /
        pathType: Prefix
        backend:
          service:
            name: frontend
            port:
              number: 80
```

**Apply Ingress:**
```bash
kubectl apply -f infrastructure/k8s/ingress/ingress.yaml

# Enable ingress addon if not already enabled
minikube addons enable ingress

# Verify
kubectl get ingress -n phase5
```

#### 7.2 Configure Host File

```bash
# Windows (PowerShell as Administrator)
$ip = minikube ip
Add-Content -Path "C:\Windows\System32\drivers\etc\hosts" -Value "$ip phase5.local"

# Verify
Get-Content C:\Windows\System32\drivers\etc\hosts | Select-String phase5.local
```

---

### 13.10 Step 8: Verification and Testing

#### 8.1 Comprehensive Status Check

```bash
#!/bin/bash
# Complete deployment verification

echo "============================================"
echo "Phase V Part B - Deployment Status"
echo "============================================"
echo ""

echo "=== CLUSTER STATUS ==="
minikube status

echo ""
echo "=== DAPR STATUS ==="
dapr status -k

echo ""
echo "=== PODS STATUS ==="
kubectl get pods -n phase5

echo ""
echo "=== DEPLOYMENTS STATUS ==="
kubectl get deployments -n phase5

echo ""
echo "=== SERVICES STATUS ==="
kubectl get services -n phase5

echo ""
echo "=== DAPR COMPONENTS ==="
kubectl get components -n phase5

echo ""
echo "=== INGRESS STATUS ==="
kubectl get ingress -n phase5

echo ""
echo "============================================"
echo "Access Information"
echo "============================================"
echo "Frontend:       http://phase5.local"
echo "Backend API:    http://phase5.local/api/v1/tasks"
echo "WebSocket:      ws://phase5.local/ws"
echo "Health Check:   http://phase5.local/health"
echo "Dapr Dashboard: http://localhost:8080"
echo ""
echo "Minikube IP: $(minikube ip)"
```

#### 8.2 Test API Endpoints

```bash
# Test health endpoint
curl http://phase5.local/health

# Expected: {"status":"healthy","service":"backend",...}

# Test Task API
curl http://phase5.local/api/v1/tasks

# Expected: {"tasks":[...]}

# Create a task
curl -X POST http://phase5.local/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Task","description":"Deployment verification","priority":"high"}'

# Expected: {"task":{"id":"uuid","title":"Test Task",...}}
```

#### 8.3 Test Event Publishing

```bash
# Publish event via Dapr
curl -X POST http://localhost:3500/v1.0/publish/pubsub/task.events \
  -H "Content-Type: application/json" \
  -d '{"type":"task.created","data":{"task_id":"test-123"}}'

# Expected: {"success":true}

# Check notification service received event
kubectl logs -n phase5 -l app=notification-service | grep "task.created"
```

#### 8.4 Test State Management

```bash
# Save state via Dapr
curl -X POST http://localhost:3500/v1.0/state/statestore \
  -H "Content-Type: application/json" \
  -d '[{"key":"test:key","value":{"data":"deployment-test"}}]'

# Retrieve state
curl http://localhost:3500/v1.0/state/statestore/test:key

# Expected: {"data":"deployment-test"}
```

---

### 13.11 Troubleshooting

#### Issue 1: Pods Stuck in Pending

```bash
# Check resource availability
kubectl describe pod <pod-name> -n phase5

# Check events
kubectl get events -n phase5 --sort-by='.lastTimestamp'

# Solution: Reduce resource requests or increase cluster resources
minikube stop
minikube start --cpus=4 --memory=8192
```

#### Issue 2: Dapr Sidecar Not Injecting

```bash
# Check Dapr injector
kubectl logs -n default -l app=dapr-sidecar-injector

# Restart Dapr
dapr uninstall -k
dapr init -k

# Restart deployment
kubectl rollout restart deployment/backend -n phase5
```

#### Issue 3: Service Not Accessible

```bash
# Check service endpoints
kubectl get endpoints <service-name> -n phase5

# Check ingress logs
kubectl logs -n phase5 -l app.kubernetes.io/name=ingress-nginx

# Verify host file
cat C:\Windows\System32\drivers\etc\hosts | grep phase5.local
```

#### Issue 4: Event Not Flowing

```bash
# Check subscriptions
kubectl get subscriptions -n phase5

# Check pubsub component
kubectl get components pubsub -n phase5 -o yaml

# Check service logs
kubectl logs -n phase5 -l app=notification-service --tail=100
```

#### Issue 5: Database Connection Failed

```bash
# Check PostgreSQL is running
kubectl get pod postgres-0 -n phase5

# Check secrets
kubectl get secret postgres-secret -n phase5 -o jsonpath='{.data}' | jq

# Test connection
kubectl run postgres-test --image=postgres:15-alpine -n phase5 --rm -it -- \
  psql -h postgres -U admin -d phase5 -c "SELECT 1"
```

---

### 13.12 Deployment Checklist

Use this checklist to verify deployment completion:

**Infrastructure:**
- [ ] Minikube cluster running
- [ ] Dapr initialized
- [ ] Redis deployed and ready
- [ ] PostgreSQL deployed and ready
- [ ] Redpanda deployed and ready

**Dapr Components:**
- [ ] Pub/Sub component deployed
- [ ] State Store component deployed
- [ ] Cron binding deployed
- [ ] Subscriptions configured

**Services:**
- [ ] Backend service deployed
- [ ] Notification service deployed
- [ ] WebSocket service deployed
- [ ] Recurring service deployed
- [ ] All pods running (2/2 containers)

**Networking:**
- [ ] Ingress configured
- [ ] Host file updated
- [ ] Health endpoints accessible

**Testing:**
- [ ] Task API working
- [ ] Event publishing working
- [ ] State management working
- [ ] Logs visible

---

## 14. Part B Quick Reference

### 14.1 Common Commands

```bash
# Start deployment
./scripts/start-local.sh

# View all pods
kubectl get pods -n phase5

# View logs
kubectl logs -n phase5 -l app=backend -f

# View Dapr sidecar logs
kubectl logs -n phase5 -l app=backend -c daprd -f

# Restart deployment
kubectl rollout restart deployment/backend -n phase5

# Scale service
kubectl scale deployment backend --replicas=5 -n phase5

# Access Dapr dashboard
dapr dashboard -k

# Reset environment
./scripts/reset.sh
```

### 14.2 Access URLs

| Service | URL |
|---------|-----|
| Frontend | http://phase5.local |
| Backend API | http://phase5.local/api/v1/tasks |
| WebSocket | ws://phase5.local/ws |
| Health Check | http://phase5.local/health |
| Dapr Dashboard | http://localhost:8080 |

### 14.3 Port Mapping

| Service | Port |
|---------|------|
| Backend | 3001 |
| Notification | 3004 |
| WebSocket | 3005 |
| Recurring | 3003 |
| Redis | 6379 |
| PostgreSQL | 5432 |
| Redpanda | 9092 |

---

**END OF PART B IMPLEMENTATION**

*This implementation guide provides copy-paste ready templates for deploying Phase V Part B. Follow steps sequentially for successful deployment.*

*Part B Implementation Added: February 20, 2026*


---

## 16. Part C: Cloud Deployment Implementation Guide

### 16.1 Overview

This section provides **copy-paste ready implementation templates** for deploying Phase V platform to cloud infrastructure (DigitalOcean DOKS, Google GKE, or Azure AKS) with full Dapr integration, Kafka messaging, CI/CD automation, and comprehensive monitoring.

**Implementation Time:** 6-8 hours for initial setup  
**Team Size:** 2-3 engineers  
**Prerequisites:** Cloud account, GitHub account, Domain configured

---

### 16.2 Phase 1: Cloud Infrastructure Setup

#### Step 1: Create Kubernetes Cluster

**DigitalOcean DOKS:**
```bash
#!/bin/bash
# scripts/create-cluster-digitalocean.sh

set -e

echo "Creating DigitalOcean Kubernetes Cluster..."

# Create cluster
doctl kubernetes cluster create phase5-production \
  --region nyc1 \
  --version 1.28.2-do.0 \
  --count 3 \
  --size s-2vcpu-4gb \
  --auto-upgrade \
  --monitoring \
  --ha \
  --wait

# Save kubeconfig
doctl kubernetes cluster kubeconfig save phase5-production

# Verify
kubectl get nodes
kubectl cluster-info

echo "✅ Cluster created successfully!"
```

**Google Cloud GKE:**
```bash
#!/bin/bash
# scripts/create-cluster-gcloud.sh

set -e

echo "Creating Google Kubernetes Engine Cluster..."

# Create cluster
gcloud container clusters create phase5-production \
  --zone us-central1-a \
  --num-nodes 3 \
  --machine-type e2-standard-2 \
  --enable-autoupgrade \
  --enable-autoscaling \
  --min-nodes 3 \
  --max-nodes 10 \
  --enable-ip-alias \
  --enable-network-policy

# Get credentials
gcloud container clusters get-credentials phase5-production --zone us-central1-a

# Verify
kubectl get nodes
kubectl cluster-info

echo "✅ Cluster created successfully!"
```

**Azure AKS:**
```bash
#!/bin/bash
# scripts/create-cluster-azure.sh

set -e

echo "Creating Azure Kubernetes Service Cluster..."

# Create resource group
az group create \
  --name phase5-rg \
  --location eastus

# Create cluster
az aks create \
  --resource-group phase5-rg \
  --name phase5-production \
  --node-count 3 \
  --node-vm-size Standard_B2s \
  --enable-managed-identity \
  --enable-cluster-autoscaler \
  --min-count 3 \
  --max-count 10 \
  --enable-addons monitoring \
  --generate-ssh-keys

# Get credentials
az aks get-credentials \
  --resource-group phase5-rg \
  --name phase5-production

# Verify
kubectl get nodes
kubectl cluster-info

echo "✅ Cluster created successfully!"
```

---

#### Step 2: Configure Namespaces and RBAC

**Create Namespace Manifest:**
```yaml
# infrastructure/namespaces/namespaces.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: phase5-production
  labels:
    env: production
    monitoring: enabled
---
apiVersion: v1
kind: Namespace
metadata:
  name: observability
  labels:
    monitoring: enabled
---
apiVersion: v1
kind: Namespace
metadata:
  name: dapr-system
```

**Apply Namespaces:**
```bash
kubectl apply -f infrastructure/namespaces/namespaces.yaml
```

**ServiceAccount Manifest:**
```yaml
# infrastructure/rbac/serviceaccounts.yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: deployment-agent-sa
  namespace: phase5-production
  labels:
    app: deployment-agent
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: monitoring-agent-sa
  namespace: observability
  labels:
    app: monitoring-agent
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: app-service-sa
  namespace: phase5-production
  labels:
    app: phase5-services
```

**Role Manifest:**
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
  verbs: ["get", "list", "create", "update", "delete", "watch"]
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
- nonResourceURLs: ["/metrics", "/healthz"]
  verbs: ["get"]
```

**RoleBinding Manifest:**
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

**Apply RBAC:**
```bash
kubectl apply -f infrastructure/rbac/serviceaccounts.yaml
kubectl apply -f infrastructure/rbac/roles.yaml
kubectl apply -f infrastructure/rbac/rolebindings.yaml

# Verify
kubectl get serviceaccounts -n phase5-production
kubectl get roles -n phase5-production
kubectl get rolebindings -n phase5-production
```

---

### 16.3 Phase 2: Dapr Deployment

#### Step 3: Install Dapr Control Plane

**Installation Script:**
```bash
#!/bin/bash
# scripts/install-dapr.sh

set -e

echo "Installing Dapr Control Plane..."

# Add Dapr Helm repo
helm repo add dapr https://dapr.github.io/helm-charts/
helm repo update

# Install Dapr with HA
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

# Verify
echo "Waiting for Dapr pods to be ready..."
kubectl wait --for=condition=ready pod --all -n dapr-system --timeout=300s

# Show status
dapr status -k

echo "✅ Dapr installed successfully!"
```

---

#### Step 4: Deploy Dapr Components

**Kafka Pub/Sub Component:**
```yaml
# infrastructure/dapr/components/kafka-pubsub.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kafka-pubsub
  namespace: phase5-production
  annotations:
    version: 1.0.0
    description: "Kafka-based Pub/Sub for event-driven communication"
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
  - name: consumeBatchSize
    value: "10"
  - name: maxInFlightMessages
    value: "100"
```

**PostgreSQL State Store:**
```yaml
# infrastructure/dapr/components/postgres-statestore.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: postgres-statestore
  namespace: phase5-production
  annotations:
    version: 1.0.0
    description: "PostgreSQL state store for persistent storage"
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
  - name: skipCreateTable
    value: "false"
```

**Cron Binding:**
```yaml
# infrastructure/dapr/components/cron-binding.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: cron-trigger
  namespace: phase5-production
  annotations:
    version: 1.0.0
    description: "Cron binding for scheduled task execution"
spec:
  type: bindings.cron
  version: v1
  metadata:
  - name: schedule
    value: "@every 1m"
  - name: direction
    value: "input"
```

**Kubernetes Secrets Store:**
```yaml
# infrastructure/dapr/components/kubernetes-secrets.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kubernetes-secrets
  namespace: phase5-production
  annotations:
    version: 1.0.0
    description: "Kubernetes secrets store for sensitive data"
spec:
  type: secretstores.kubernetes
  version: v1
```

**Apply All Components:**
```bash
#!/bin/bash
# scripts/deploy-dapr-components.sh

set -e

echo "Deploying Dapr Components..."

kubectl apply -f infrastructure/dapr/components/
kubectl apply -f infrastructure/dapr/configurations/

# Verify
echo "Waiting for components to be ready..."
sleep 10

kubectl get components -n phase5-production
kubectl get configurations -n phase5-production

echo "✅ Dapr components deployed!"
```

---

### 16.4 Phase 3: Kafka Setup

#### Step 5: Deploy Kafka Cluster

**Install Strimzi Operator:**
```bash
#!/bin/bash
# scripts/install-kafka.sh

set -e

echo "Installing Kafka Cluster with Strimzi..."

# Add Strimzi Helm repo
helm repo add strimzi https://strimzi.io/charts/
helm repo update

# Install Strimzi operator
helm install strimzi strimzi/strimzi-kafka-operator \
  --namespace phase5-production \
  --set watchNamespaces="{phase5-production}" \
  --wait

# Verify operator
kubectl wait deployment/strimzi-cluster-operator \
  --for=condition=available --timeout=300s -n phase5-production

echo "✅ Strimzi operator installed!"
```

**Kafka Cluster Manifest:**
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
      - name: tls
        port: 9093
        type: internal
        tls: true
    config:
      offsets.topic.replication.factor: 3
      transaction.state.log.replication.factor: 3
      transaction.state.log.min.isr: 2
      default.replication.factor: 3
      min.insync.replicas: 2
      log.retention.hours: 168  # 7 days
    storage:
      type: jbod
      volumes:
      - id: 0
        type: persistent-claim
        size: 10Gi
        deleteClaim: false
    resources:
      requests:
        memory: 2Gi
        cpu: 500m
      limits:
        memory: 4Gi
        cpu: 1000m
  zookeeper:
    replicas: 3
    storage:
      type: persistent-claim
      size: 5Gi
      deleteClaim: false
    resources:
      requests:
        memory: 1Gi
        cpu: 250m
      limits:
        memory: 2Gi
        cpu: 500m
  entityOperator:
    topicOperator: {}
    userOperator: {}
```

**Apply Kafka:**
```bash
kubectl apply -f infrastructure/kafka/kafka-cluster.yaml

# Wait for Kafka
kubectl wait kafka/phase5-kafka \
  --for=condition=Ready --timeout=300s -n phase5-production

# Verify
kubectl get kafka -n phase5-production
kubectl get pods -n phase5-production | grep kafka
```

---

#### Step 6: Create Kafka Topics

**Topics Manifest:**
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
    retention.ms: 604800000  # 7 days
    segment.bytes: 1073741824  # 1GB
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

**Apply Topics:**
```bash
kubectl apply -f infrastructure/kafka/topics.yaml

# Verify
kubectl get kafkatopics -n phase5-production
```

---

### 16.5 Phase 4: CI/CD Pipeline Implementation

#### Step 7: Create GitHub Actions Workflow

**Complete CI/CD Workflow:**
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
  DAPR_VERSION: 1.12.0

jobs:
  # Job 1: Build and Test
  build-and-test:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: '**/package-lock.json'
      
      - name: Install dependencies
        run: |
          npm ci
          npm run build --workspaces
      
      - name: Run linter
        run: npm run lint --workspaces
      
      - name: Run unit tests
        run: npm run test:unit --workspaces
        env:
          CI: true
      
      - name: Run integration tests
        run: npm run test:integration --workspaces
        env:
          CI: true
          DATABASE_URL: postgresql://test:test@localhost:5432/test
      
      - name: Security audit
        run: npm audit --audit-level=high
      
      - name: Upload test results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: test-results
          path: '**/test-results.xml'

  # Job 2: Build Docker Images
  build-images:
    needs: build-and-test
    runs-on: ubuntu-latest
    timeout-minutes: 20
    strategy:
      fail-fast: false
      matrix:
        service: [backend, notification-service, websocket-service, recurring-service]
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2
      
      - name: Login to Container Registry
        uses: docker/login-action@v2
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      
      - name: Build and push Docker image
        uses: docker/build-push-action@v4
        with:
          context: services/${{ matrix.service }}
          push: true
          tags: |
            ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:${{ github.sha }}
            ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max
          platforms: linux/amd64

  # Job 3: Deploy to Staging
  deploy-staging:
    needs: build-images
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    environment:
      name: staging
      url: https://staging.phase5.io
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
      
      - name: Setup kubectl
        uses: azure/setup-kubectl@v3
        with:
          version: 'v1.28.0'
      
      - name: Configure kubeconfig
        run: |
          mkdir -p ~/.kube
          echo "${{ secrets.KUBE_CONFIG_STAGING }}" | base64 -d > ~/.kube/config
      
      - name: Install Dapr CLI
        run: |
          curl -fsSL https://raw.githubusercontent.com/dapr/cli/master/install/install.sh | bash
      
      - name: Deploy to staging
        run: |
          kubectl apply -f k8s/staging/ -n phase5-staging
          dapr apply -f infrastructure/dapr/components/ -n phase5-staging
      
      - name: Wait for deployment
        run: |
          kubectl wait --for=condition=available deployment --all -n phase5-staging --timeout=300s
      
      - name: Health check
        run: |
          curl -f https://staging-api.phase5.io/health

  # Job 4: Deploy to Production
  deploy-production:
    needs: [build-and-test, build-images, deploy-staging]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    timeout-minutes: 20
    environment:
      name: production
      url: https://api.phase5.io
    steps:
      - name: Checkout code
        uses: actions/checkout@v3
      
      - name: Setup kubectl
        uses: azure/setup-kubectl@v3
        with:
          version: 'v1.28.0'
      
      - name: Configure kubeconfig
        run: |
          mkdir -p ~/.kube
          echo "${{ secrets.KUBE_CONFIG_PRODUCTION }}" | base64 -d > ~/.kube/config
      
      - name: Install Dapr CLI
        run: |
          curl -fsSL https://raw.githubusercontent.com/dapr/cli/master/install/install.sh | bash
      
      - name: Create deployment backup
        run: |
          kubectl get deployments -n phase5-production -o yaml > backup-deployments-${{ github.sha }}.yaml
      
      - name: Deploy to production
        run: |
          kubectl apply -f k8s/production/ -n phase5-production
          dapr apply -f infrastructure/dapr/components/ -n phase5-production
      
      - name: Wait for deployment
        run: |
          kubectl wait --for=condition=available deployment --all -n phase5-production --timeout=300s
      
      - name: Health check
        run: |
          curl -f https://api.phase5.io/health
      
      - name: Notify success
        if: success()
        uses: slackapi/slack-github-action@v1.23.0
        with:
          payload: |
            {
              "text": "✅ Production Deployment Successful",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "*Production Deployment Successful*\n• Commit: ${{ github.sha }}\n• Environment: Production\n• Time: ${{ github.event.head_commit.timestamp }}"
                  }
                }
              ]
            }
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
      
      - name: Notify failure
        if: failure()
        uses: slackapi/slack-github-action@v1.23.0
        with:
          payload: |
            {
              "text": "❌ Production Deployment Failed",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "*Production Deployment Failed*\n• Commit: ${{ github.sha }}\n• Please check the logs immediately"
                  }
                }
              ]
            }
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
      
      - name: Auto-rollback on failure
        if: failure()
        run: |
          kubectl rollout undo deployment/backend -n phase5-production
          kubectl rollout undo deployment/notification-service -n phase5-production
```

---

#### Step 8: Configure GitHub Secrets

**Secrets Setup Script:**
```bash
#!/bin/bash
# scripts/setup-github-secrets.sh

set -e

echo "Setting up GitHub Secrets..."

# Get kubeconfig
echo "Getting kubeconfig..."
cli kubernetes cluster kubeconfig show > kubeconfig-production
base64 -w0 kubeconfig-production > kubeconfig-production.b64

echo "✅ Kubeconfig prepared"
echo ""
echo "Add the following secrets to GitHub:"
echo "Repository: https://github.com/$(git remote get-url origin | sed 's/.*\///' | sed 's/\.git$//')/settings/secrets/actions"
echo ""
echo "Required secrets:"
echo "1. KUBE_CONFIG_PRODUCTION: $(cat kubeconfig-production.b64)"
echo "2. KUBE_CONFIG_STAGING: <staging-kubeconfig-base64>"
echo "3. SLACK_WEBHOOK_URL: https://hooks.slack.com/services/YOUR/WEBHOOK/URL"
echo "4. DB_PASSWORD: <your-database-password>"
echo "5. REDIS_PASSWORD: <your-redis-password>"
echo "6. JWT_SECRET: <your-jwt-secret>"
echo ""
echo "✅ Secrets setup complete!"
```

---

### 16.6 Phase 5: Monitoring Implementation

#### Step 9: Deploy Prometheus and Grafana

**Install Monitoring Stack:**
```bash
#!/bin/bash
# scripts/install-monitoring.sh

set -e

echo "Installing Monitoring Stack..."

# Add Prometheus Helm repo
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Install Prometheus stack
helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace observability \
  --create-namespace \
  --set prometheus.service.type=ClusterIP \
  --set grafana.service.type=ClusterIP \
  --set alertmanager.service.type=ClusterIP \
  --set prometheus.prometheusSpec.serviceMonitorSelectorNilUsesHelmValues=false \
  --set prometheus.prometheusSpec.retention=15d \
  --set prometheus.resources.requests.memory=400Mi \
  --set prometheus.resources.requests.cpu=200m \
  --wait

# Verify
kubectl wait deployment/prometheus-operator \
  --for=condition=available --timeout=300s -n observability

echo "✅ Monitoring stack installed!"
echo ""
echo "Access Grafana:"
echo "  kubectl port-forward svc/prometheus-grafana -n observability 3000:80"
echo "  Username: admin"
echo "  Password: $(kubectl get secret prometheus-grafana -n observability -o jsonpath='{.data.admin-password}' | base64 -d)"
```

---

#### Step 10: Configure Alerts

**Alert Rules Manifest:**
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
        description: "Error rate is {{ $value | humanizePercentage }} for the last 5 minutes"
    
    - alert: PodNotReady
      expr: |
        kube_pod_status_ready{namespace="phase5-production",condition="true"} == 0
      for: 5m
      labels:
        severity: warning
      annotations:
        summary: "Pod {{ $labels.pod }} is not ready"
        description: "Pod has been unready for more than 5 minutes"
    
    - alert: HighMemoryUsage
      expr: |
        container_memory_usage_bytes{namespace="phase5-production"} 
        / container_spec_memory_limit_bytes{namespace="phase5-production"} > 0.9
      for: 10m
      labels:
        severity: warning
      annotations:
        summary: "High memory usage on {{ $labels.pod }}"
        description: "Memory usage is above 90% for 10 minutes"
    
    - alert: DaprSidecarDown
      expr: |
        up{namespace="phase5-production",dapr_io_sidecar="true"} == 0
      for: 2m
      labels:
        severity: critical
      annotations:
        summary: "Dapr sidecar down for {{ $labels.app_id }}"
        description: "Dapr sidecar has been down for more than 2 minutes"
```

**Apply Alerts:**
```bash
kubectl apply -f monitoring/alerts/phase5-alerts.yaml

# Verify
kubectl get prometheusrules -n observability
```

---

### 16.7 Phase 6: Security & Final Steps

#### Step 11: Deploy Secrets

**Secrets Manifest:**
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
  jwt-secret: "your-jwt-secret-here-change-in-production"
  database-url: "postgresql://admin:password@postgres:5432/phase5"
```

**Apply Secrets:**
```bash
kubectl apply -f infrastructure/secrets/secrets.yaml

# Verify
kubectl get secrets -n phase5-production
```

---

#### Step 12: Deploy All Services

**Complete Deployment Script:**
```bash
#!/bin/bash
# scripts/deploy-production.sh

set -e

NAMESPACE="phase5-production"

echo "=== Phase 5 Production Deployment ==="

# Step 1: Deploy secrets
echo "[1/5] Deploying secrets..."
kubectl apply -f infrastructure/secrets/secrets.yaml -n $NAMESPACE

# Step 2: Deploy Dapr components
echo "[2/5] Deploying Dapr components..."
kubectl apply -f infrastructure/dapr/components/ -n $NAMESPACE
kubectl apply -f infrastructure/dapr/configurations/ -n $NAMESPACE

# Step 3: Deploy Kafka
echo "[3/5] Deploying Kafka..."
kubectl apply -f infrastructure/kafka/ -n $NAMESPACE

# Step 4: Deploy services
echo "[4/5] Deploying services..."
kubectl apply -f k8s/production/ -n $NAMESPACE

# Step 5: Wait for deployments
echo "[5/5] Waiting for deployments..."
kubectl wait --for=condition=available deployment --all -n $NAMESPACE --timeout=300s

echo "=== Deployment Complete ==="
echo ""
echo "Services:"
kubectl get pods -n $NAMESPACE
echo ""
echo "Dapr Components:"
kubectl get components -n $NAMESPACE
echo ""
echo "Kafka Topics:"
kubectl get kafkatopics -n $NAMESPACE
```

---

#### Step 13: Final Verification

**Verification Script:**
```bash
#!/bin/bash
# scripts/verify-deployment.sh

set -e

NAMESPACE="phase5-production"

echo "=== Cluster Status ==="
kubectl cluster-info

echo ""
echo "=== Namespaces ==="
kubectl get namespaces | grep -E "phase5|observability|dapr"

echo ""
echo "=== Pods ==="
kubectl get pods -n $NAMESPACE

echo ""
echo "=== Dapr Components ==="
kubectl get components -n $NAMESPACE

echo ""
echo "=== Kafka Topics ==="
kubectl get kafkatopics -n $NAMESPACE

echo ""
echo "=== Services ==="
kubectl get services -n $NAMESPACE

echo ""
echo "=== Dapr Status ==="
dapr status -k

echo ""
echo "=== Verification Complete ==="
```

---

### 16.8 Troubleshooting Guide

#### Issue 1: Cluster Creation Fails

**Error:**
```
Error: Insufficient quota
```

**Solution:**
```bash
# Check quota
doctl account get
# OR
gcloud compute project-info describe
# OR
az account show

# Request quota increase or reduce node count
```

#### Issue 2: Dapr Components Not Ready

**Error:**
```
Component kafka-pubsub not ready
```

**Solution:**
```bash
# Check component status
kubectl describe component kafka-pubsub -n phase5-production

# Check Kafka is running
kubectl get kafka -n phase5-production

# Restart Dapr operator
kubectl rollout restart deployment/dapr-operator -n dapr-system
```

#### Issue 3: CI/CD Pipeline Fails

**Error:**
```
Error: unauthorized: authentication required
```

**Solution:**
```bash
# Verify GitHub secrets
# Go to Settings → Secrets → Actions

# Re-add KUBE_CONFIG_PRODUCTION
# Ensure base64 encoding is correct
```

#### Issue 4: Kafka Topics Not Created

**Error:**
```
KafkaTopic not ready
```

**Solution:**
```bash
# Check Strimzi operator
kubectl get deployment strimzi-cluster-operator -n phase5-production

# Check operator logs
kubectl logs -l strimzi.io/kind=cluster-operator -n phase5-production

# Recreate topics
kubectl apply -f infrastructure/kafka/topics.yaml
```

---

### 16.9 Quick Reference

#### Access URLs

| Service | URL |
|---------|-----|
| Grafana | http://localhost:3000 |
| Prometheus | http://localhost:9090 |
| Dapr Dashboard | http://localhost:8080 |
| API (Production) | https://api.phase5.io |
| API (Staging) | https://staging-api.phase5.io |

#### Common Commands

```bash
# Deploy all
./scripts/deploy-production.sh

# Verify deployment
./scripts/verify-deployment.sh

# View logs
kubectl logs -l app=backend -n phase5-production -f

# Scale service
kubectl scale deployment backend --replicas=5 -n phase5-production

# Rollback
kubectl rollout undo deployment/backend -n phase5-production
```

---

**END OF PART C IMPLEMENTATION**

*Ready to deploy! Follow the steps sequentially for successful cloud deployment with full Dapr, Kafka, CI/CD, and monitoring integration.*

*Part C Implementation Added: February 20, 2026*
