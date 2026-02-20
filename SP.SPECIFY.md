# SP.SPECIFY — Phase V Detailed System Specification

**Document Version:** 1.0.0  
**Status:** Approved  
**Date:** February 19, 2026  
**Project:** Advanced Cloud-Native Event-Driven Task Management Platform  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [System Overview](#2-system-overview)
3. [Microservices Specification](#3-microservices-specification)
4. [Event Schema Specification](#4-event-schema-specification)
5. [API Specification](#5-api-specification)
6. [Data Layer Specification](#6-data-layer-specification)
7. [Infrastructure Specification](#7-infrastructure-specification)
8. [Distributed Runtime Integration](#8-distributed-runtime-integration)
9. [Advanced Features Specification](#9-advanced-features-specification)
10. [Reliability Mechanisms](#10-reliability-mechanisms)
11. [Security Specification](#11-security-specification)
12. [CI/CD Specification](#12-cicd-specification)
13. [Operational Runbook](#13-operational-runbook)
14. [Appendices](#14-appendices)

---

## 1. Executive Summary

### 1.1 Purpose

This document provides a complete technical specification for implementing the Phase V platform—a production-grade, cloud-native, event-driven distributed task management system. This specification is implementation-ready and contains all details required for developers to build the platform without ambiguity.

### 1.2 Scope

This specification covers:
- Three core microservices (Task, Reminder, Recurring)
- Event-driven communication infrastructure
- Dapr distributed runtime integration
- Database schemas and data contracts
- API endpoints and request/response formats
- Infrastructure and deployment configurations
- Reliability and security mechanisms
- CI/CD pipeline definitions

### 1.3 Target Audience

- Backend Engineers implementing microservices
- DevOps Engineers configuring infrastructure
- QA Engineers writing test cases
- System Architects reviewing design decisions
- Technical Leads planning implementation phases

---

## 2. System Overview

### 2.1 Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          Kubernetes Cluster                              │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────┐     │
│  │                    Ingress Controller                           │     │
│  │                    (nginx/traefik)                              │     │
│  └────────────────────────┬───────────────────────────────────────┘     │
│                           │ HTTPS :443                                   │
│  ┌────────────────────────▼───────────────────────────────────────┐     │
│  │                     API Gateway                                 │     │
│  │                  (Kong/Traefik)                                 │     │
│  │              Rate Limiting | Auth | Routing                     │     │
│  └──────┬─────────────────────┬──────────────────────┬─────────────┘     │
│         │                     │                       │                   │
│  ┌──────▼──────┐      ┌──────▼──────┐        ┌───────▼──────┐           │
│  │   Task      │      │  Reminder   │        │  Recurring   │           │
│  │  Service    │      │   Service   │        │   Service    │           │
│  │  :3001      │      │   :3002     │        │   :3003      │           │
│  └──────┬──────┘      └──────┬──────┘        └───────┬──────┘           │
│         │ Dapr Sidecar       │ Dapr Sidecar          │ Dapr Sidecar     │
│         └────────┬───────────┴────────┬──────────────┘                  │
│                  │                    │                                   │
│         ┌────────▼────────────────────▼──────────┐                      │
│         │         Dapr Runtime Layer             │                      │
│         │  ┌──────────┐  ┌──────────────┐       │                      │
│         │  │ Pub/Sub  │  │ State Store  │       │                      │
│         │  │ (Redis)  │  │ (PostgreSQL) │       │                      │
│         │  └──────────┘  └──────────────┘       │                      │
│         └────────────────┬───────────────────────┘                      │
│                          │                                              │
│         ┌────────────────▼───────────────────────┐                      │
│         │        Infrastructure Layer            │                      │
│         │  ┌──────────┐  ┌──────────────┐       │                      │
│         │  │  Redis   │  │  PostgreSQL  │       │                      │
│         │  │ :6379    │  │    :5432     │       │                      │
│         │  └──────────┘  └──────────────┘       │                      │
│         └────────────────────────────────────────┘                      │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Component Matrix

| Component | Technology | Purpose | Port |
|-----------|------------|---------|------|
| Task Service | Node.js 20 + Express | Task CRUD operations | 3001 |
| Reminder Service | Node.js 20 + Express | Reminder scheduling | 3002 |
| Recurring Service | Node.js 20 + Express | Recurring task engine | 3003 |
| Dapr Sidecar | Dapr 1.12+ | Distributed runtime | 3500 (HTTP), 50001 (gRPC) |
| API Gateway | Traefik 2.10+ | Request routing, auth | 80, 443 |
| Redis | Redis 7.2+ | Pub/Sub, cache | 6379 |
| PostgreSQL | PostgreSQL 15+ | Primary data store | 5432 |

### 2.3 Communication Flows

#### 2.3.1 Task Creation Flow

```
┌──────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│Client │     │  Gateway │     │   Task   │     │  Dapr    │     │ Reminder │
│       │     │          │     │  Service │     │  Pub/Sub │     │  Service │
└───┬───┘     └────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
    │              │                │                │                │
    │ POST /tasks  │                │                │                │
    │─────────────>│                │                │                │
    │              │  Forward       │                │                │
    │              │───────────────>│                │                │
    │              │                │ Validate       │                │
    │              │                │                │                │
    │              │                │ INSERT task    │                │
    │              │                │───────────────>│                │
    │              │                │                │                │
    │              │                │ Publish        │                │
    │              │                │ task.created   │                │
    │              │                │───────────────>│                │
    │              │                │                │                │
    │              │                │                │  Subscribe     │
    │              │                │                │<──────────────>│
    │              │                │                │                │
    │              │                │                │  Route event   │
    │              │                │                │───────────────>│
    │              │                │                │                │
    │              │                │                │                │ Create reminder
    │              │                │                │                │
    │  201 Created │                │                │                │
    │<─────────────│                │                │                │
    │              │                │                │                │
```

#### 2.3.2 Event-Driven Reminder Trigger

```
┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│   Cron   │     │ Recurring│     │  Dapr    │     │ Reminder │
│  Binding │     │  Service │     │  Pub/Sub │     │  Service │
└────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │                │
     │ Every minute   │                │                │
     │───────────────>│                │                │
     │                │                │                │
     │                │ Query due      │                │
     │                │ reminders      │                │
     │                │                │                │
     │                │ Publish        │                │
     │                │ reminder.due   │                │
     │                │───────────────>│                │
     │                │                │                │
     │                │                │  Subscribe     │
     │                │                │<──────────────>│
     │                │                │                │
     │                │                │  Route         │
     │                │                │───────────────>│
     │                │                │                │
     │                │                │                │ Send notification
     │                │                │                │
```

---

## 3. Microservices Specification

### 3.1 Task Service

#### 3.1.1 Responsibilities

- CRUD operations for tasks
- Priority management (P0-P3)
- Tag assignment and management
- Search, filter, and sort operations
- Task status transitions
- Event publishing for all state changes

#### 3.1.2 Service Configuration

```yaml
# services/task-service/package.json
{
  "name": "task-service",
  "version": "1.0.0",
  "main": "dist/index.js",
  "scripts": {
    "start": "node dist/index.js",
    "dev": "ts-node-dev src/index.ts",
    "build": "tsc",
    "test": "jest",
    "lint": "eslint src/"
  },
  "dependencies": {
    "express": "^4.18.2",
    "@dapr/dapr": "^3.4.0",
    "uuid": "^9.0.0",
    "zod": "^3.22.4",
    "winston": "^3.11.0"
  }
}
```

#### 3.1.3 API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/tasks` | Create new task | Yes |
| GET | `/tasks` | List tasks (with filters) | Yes |
| GET | `/tasks/:id` | Get task by ID | Yes |
| PUT | `/tasks/:id` | Update task | Yes |
| DELETE | `/tasks/:id` | Delete task | Yes |
| POST | `/tasks/:id/complete` | Mark task complete | Yes |
| GET | `/tasks/search` | Search tasks | Yes |
| GET | `/tasks/:id/events` | Get task event history | Yes |

#### 3.1.4 Request/Response Specifications

**POST /tasks**

```typescript
// Request
interface CreateTaskRequest {
  title: string;           // Required, 1-255 chars
  description?: string;    // Optional, max 5000 chars
  priority?: number;       // 0-3, default 0
  dueDate?: string;        // ISO 8601 format
  tags?: string[];         // Max 10 tags
  metadata?: Record<string, any>;  // Arbitrary JSON
  recurringPattern?: {     // Optional recurring config
    type: 'daily' | 'weekly' | 'monthly' | 'custom';
    cronExpression?: string;
    endDate?: string;
    maxOccurrences?: number;
  };
}

// Response (201 Created)
interface CreateTaskResponse {
  id: string;              // UUID v4
  title: string;
  description: string | null;
  priority: number;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  dueDate: string | null;
  createdAt: string;       // ISO 8601
  updatedAt: string;       // ISO 8601
  tags: string[];
  metadata: Record<string, any>;
  userId: string;
}

// Error Response (400 Bad Request)
interface ErrorResponse {
  error: {
    code: string;          // e.g., "VALIDATION_ERROR"
    message: string;
    details?: Array<{
      field: string;
      message: string;
    }>;
  };
}
```

#### 3.1.5 Dependencies

| Dependency | Type | Required | Purpose |
|------------|------|----------|---------|
| PostgreSQL | Database | Yes | Task persistence |
| Redis Pub/Sub | Message Broker | Yes | Event distribution |
| Dapr Sidecar | Runtime | Yes | Infrastructure abstraction |
| API Gateway | Gateway | Yes | External access |

#### 3.1.6 Scaling Behavior

```yaml
# Kubernetes HPA Configuration
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: task-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: task-service
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 10
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
      - type: Percent
        value: 100
        periodSeconds: 15
      - type: Pods
        value: 4
        periodSeconds: 15
      selectPolicy: Max
```

#### 3.1.7 Failure Handling

```typescript
// Retry Configuration
const retryConfig = {
  maxRetries: 3,
  initialDelayMs: 100,
  maxDelayMs: 5000,
  factor: 2, // Exponential backoff
  retryableErrors: ['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED'],
};

// Circuit Breaker Configuration
const circuitBreakerConfig = {
  failureThreshold: 5,      // Open after 5 failures
  successThreshold: 2,      // Close after 2 successes
  timeout: 30000,           // Half-open after 30s
  monitoringWindow: 10000,  // 10 second window
};

// Timeout Configuration
const timeoutConfig = {
  databaseQuery: 5000,      // 5 seconds
  eventPublish: 3000,       // 3 seconds
  externalApi: 10000,       // 10 seconds
};
```

#### 3.1.8 Event Interactions

**Publishes:**
- `task.created` - When a new task is created
- `task.updated` - When task properties change
- `task.deleted` - When task is removed
- `task.completed` - When status changes to completed
- `task.priority_changed` - When priority is modified

**Subscribes To:**
- None (Task Service is event producer only)

---

### 3.2 Reminder Service

#### 3.2.1 Responsibilities

- Due-date tracking and monitoring
- Reminder scheduling algorithms
- Notification dispatch (email, push, webhook)
- Reminder template management
- Escalation policies

#### 3.2.2 Service Configuration

```yaml
# services/reminder-service/package.json
{
  "name": "reminder-service",
  "version": "1.0.0",
  "dependencies": {
    "express": "^4.18.2",
    "@dapr/dapr": "^3.4.0",
    "node-cron": "^3.0.3",
    "nodemailer": "^6.9.7",
    "winston": "^3.11.0"
  }
}
```

#### 3.2.3 API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/reminders` | Create reminder | Yes |
| GET | `/reminders` | List reminders | Yes |
| GET | `/reminders/:id` | Get reminder details | Yes |
| PUT | `/reminders/:id` | Update reminder | Yes |
| DELETE | `/reminders/:id` | Cancel reminder | Yes |
| POST | `/reminders/:id/acknowledge` | Acknowledge reminder | Yes |
| GET | `/reminders/pending` | Get pending reminders | Yes |

#### 3.2.4 Reminder Scheduling Algorithm

```typescript
interface ReminderScheduler {
  /**
   * Calculate next reminder time based on task due date
   */
  calculateReminderTime(task: Task): Date {
    const dueDate = new Date(task.dueDate);
    const now = new Date();
    
    // Default: remind 24 hours before due date
    let reminderTime = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);
    
    // If due date is within 24 hours, remind immediately
    if (dueDate.getTime() - now.getTime() < 24 * 60 * 60 * 1000) {
      reminderTime = now;
    }
    
    // Don't schedule reminders in the past
    if (reminderTime < now) {
      reminderTime = now;
    }
    
    return reminderTime;
  }
  
  /**
   * Escalation policy for overdue tasks
   */
  getEscalationSchedule(task: Task): ReminderSchedule[] {
    const schedules: ReminderSchedule[] = [];
    const dueDate = new Date(task.dueDate);
    
    // First reminder: 24 hours before
    schedules.push({
      time: new Date(dueDate.getTime() - 24 * 60 * 60 * 1000),
      channel: 'notification',
      priority: 'normal'
    });
    
    // Second reminder: at due date
    schedules.push({
      time: dueDate,
      channel: 'notification',
      priority: 'high'
    });
    
    // Third reminder: 1 hour after due date
    schedules.push({
      time: new Date(dueDate.getTime() + 60 * 60 * 1000),
      channel: 'email',
      priority: 'high'
    });
    
    // Fourth reminder: 24 hours after due date
    schedules.push({
      time: new Date(dueDate.getTime() + 24 * 60 * 60 * 1000),
      channel: 'email',
      priority: 'urgent'
    });
    
    return schedules;
  }
}
```

#### 3.2.5 Dependencies

| Dependency | Type | Required | Purpose |
|------------|------|----------|---------|
| PostgreSQL | Database | Yes | Reminder persistence |
| Redis Pub/Sub | Message Broker | Yes | Event subscription |
| Dapr Sidecar | Runtime | Yes | Infrastructure abstraction |
| SMTP Server | External | Optional | Email notifications |
| Push Service | External | Optional | Push notifications |

#### 3.2.6 Scaling Behavior

```yaml
# Kubernetes HPA Configuration
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: reminder-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: reminder-service
  minReplicas: 2
  maxReplicas: 8
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 60
  - type: Pods
    pods:
      metric:
        name: reminder_queue_depth
      target:
        type: AverageValue
        averageValue: 100
```

#### 3.2.7 Failure Handling

```typescript
// Dead Letter Queue for failed notifications
interface DLQConfig {
  maxRetries: 3;
  retryDelayMs: 5000;
  dlqTopic: 'reminder-failed';
  alertThreshold: 10; // Alert after 10 failures
}

// Notification delivery with retry
async function sendNotificationWithRetry(
  reminder: Reminder,
  config: DLQConfig
): Promise<void> {
  for (let attempt = 1; attempt <= config.maxRetries; attempt++) {
    try {
      await sendNotification(reminder);
      return; // Success
    } catch (error) {
      if (attempt === config.maxRetries) {
        // Send to DLQ
        await publishToDLQ({
          reminder,
          error: error.message,
          timestamp: new Date().toISOString(),
          attempts: config.maxRetries
        });
        
        // Alert if threshold exceeded
        const failureCount = await getFailureCount();
        if (failureCount >= config.alertThreshold) {
          await sendAlert('High reminder failure rate detected');
        }
      } else {
        // Wait before retry (exponential backoff)
        await sleep(config.retryDelayMs * Math.pow(2, attempt - 1));
      }
    }
  }
}
```

#### 3.2.8 Event Interactions

**Publishes:**
- `reminder.scheduled` - When reminder is created
- `reminder.triggered` - When reminder is sent
- `reminder.acknowledged` - When user acknowledges
- `reminder.expired` - When reminder passes due date

**Subscribes To:**
- `task.created` - Create reminder for new task with due date
- `task.updated` - Update reminder if due date changes
- `task.deleted` - Cancel associated reminders
- `task.completed` - Cancel pending reminders

---

### 3.3 Recurring Service

#### 3.3.1 Responsibilities

- Recurring task pattern management
- Next instance generation
- Recurrence rule validation (iCal RFC 5545 compliant)
- Exception handling (skip/modify specific instances)
- Pattern completion detection

#### 3.3.2 Service Configuration

```yaml
# services/recurring-service/package.json
{
  "name": "recurring-service",
  "version": "1.0.0",
  "dependencies": {
    "express": "^4.18.2",
    "@dapr/dapr": "^3.4.0",
    "rrule": "^2.8.1",
    "cron-parser": "^4.9.0",
    "winston": "^3.11.0"
  }
}
```

#### 3.3.3 API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/patterns` | Create recurring pattern | Yes |
| GET | `/patterns` | List patterns | Yes |
| GET | `/patterns/:id` | Get pattern details | Yes |
| PUT | `/patterns/:id` | Update pattern | Yes |
| DELETE | `/patterns/:id` | Delete pattern | Yes |
| POST | `/patterns/:id/instances` | Generate next instance | Yes |
| GET | `/patterns/:id/exceptions` | List exceptions | Yes |
| POST | `/patterns/:id/exceptions` | Add exception | Yes |

#### 3.3.4 Recurring Task Logic Rules

```typescript
interface RecurringPattern {
  id: string;
  taskId: string;              // Parent task ID
  patternType: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
  cronExpression?: string;     // For custom patterns
  interval?: number;           // Every N days/weeks/months
  daysOfWeek?: number[];       // [0-6] for weekly
  dayOfMonth?: number;         // [1-31] for monthly
  monthOfYear?: number;        // [1-12] for yearly
  startDate: string;           // ISO 8601
  endDate?: string;            // ISO 8601 or null
  maxOccurrences?: number;     // Max instances or null
  currentOccurrence: number;   // Counter
  isActive: boolean;
  metadata: {
    skipWeekends?: boolean;    // Move to Monday if weekend
    completePrevious?: boolean;// Auto-complete previous instance
    preserveTags?: boolean;    // Copy tags to new instances
  };
}

interface RecurringEngine {
  /**
   * Generate next occurrence based on pattern
   */
  getNextOccurrence(pattern: RecurringPattern): Date | null {
    const now = new Date();
    const startDate = new Date(pattern.startDate);
    
    // Check if pattern is active
    if (!pattern.isActive) return null;
    
    // Check end date
    if (pattern.endDate && new Date(pattern.endDate) <= now) {
      return null;
    }
    
    // Check max occurrences
    if (pattern.maxOccurrences && 
        pattern.currentOccurrence >= pattern.maxOccurrences) {
      return null;
    }
    
    // Calculate next occurrence
    let nextDate: Date;
    
    switch (pattern.patternType) {
      case 'daily':
        nextDate = this.calculateDaily(pattern, now);
        break;
      case 'weekly':
        nextDate = this.calculateWeekly(pattern, now);
        break;
      case 'monthly':
        nextDate = this.calculateMonthly(pattern, now);
        break;
      case 'custom':
        nextDate = this.calculateCustom(pattern, now);
        break;
    }
    
    // Handle weekend skipping
    if (pattern.metadata.skipWeekends) {
      nextDate = this.adjustForWeekend(nextDate);
    }
    
    return nextDate;
  }
  
  /**
   * Create new task instance from pattern
   */
  async createInstance(pattern: RecurringPattern): Promise<Task> {
    const parentTask = await this.getTask(pattern.taskId);
    const nextDate = this.getNextOccurrence(pattern);
    
    if (!nextDate) {
      throw new Error('No more occurrences available');
    }
    
    const newInstance: Task = {
      id: generateUUID(),
      title: `${parentTask.title} (Instance ${pattern.currentOccurrence + 1})`,
      description: parentTask.description,
      priority: parentTask.priority,
      dueDate: nextDate.toISOString(),
      tags: pattern.metadata.preserveTags ? parentTask.tags : [],
      metadata: {
        ...parentTask.metadata,
        recurringPatternId: pattern.id,
        instanceNumber: pattern.currentOccurrence + 1,
        parentTaskId: pattern.taskId
      },
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    return newInstance;
  }
  
  /**
   * Handle exceptions (specific instance modifications)
   */
  async addException(
    patternId: string,
    instanceDate: string,
    modification: 'skip' | 'modify' | 'complete'
  ): Promise<void> {
    const exception: Exception = {
      id: generateUUID(),
      patternId,
      instanceDate,
      modification,
      createdAt: new Date().toISOString()
    };
    
    await this.saveException(exception);
  }
}
```

#### 3.3.5 Dependencies

| Dependency | Type | Required | Purpose |
|------------|------|----------|---------|
| PostgreSQL | Database | Yes | Pattern persistence |
| Redis Pub/Sub | Message Broker | Yes | Event publishing |
| Dapr Cron Binding | Scheduler | Yes | Periodic instance generation |
| Task Service | Internal API | Yes | Create task instances |

#### 3.3.6 Scaling Behavior

```yaml
# Kubernetes Deployment (Single Instance with Leader Election)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: recurring-service
spec:
  replicas: 1  # Single instance to prevent duplicate generation
  strategy:
    type: Recreate  # Ensure only one instance runs at a time
```

#### 3.3.7 Failure Handling

```typescript
// Instance generation with idempotency
interface InstanceGenerator {
  async generateInstance(patternId: string): Promise<void> {
    const lockKey = `lock:recurring:${patternId}`;
    const lockValue = `${serviceId}:${Date.now()}`;
    
    // Acquire distributed lock
    const acquired = await this.acquireLock(lockKey, lockValue, 30000);
    if (!acquired) {
      logger.info('Another instance is processing, skipping');
      return;
    }
    
    try {
      const pattern = await this.getPattern(patternId);
      const nextOccurrence = this.getNextOccurrence(pattern);
      
      if (!nextOccurrence) {
        await this.deactivatePattern(patternId);
        return;
      }
      
      // Check if already generated (idempotency)
      const exists = await this.instanceExists(patternId, nextOccurrence);
      if (exists) {
        logger.info('Instance already exists, skipping');
        return;
      }
      
      // Create instance
      const newInstance = await this.createInstance(pattern);
      
      // Publish event
      await this.publishEvent('recurring.instance.created', {
        patternId,
        instanceId: newInstance.id,
        occurrence: pattern.currentOccurrence + 1
      });
      
      // Update counter
      await this.incrementOccurrence(patternId);
      
    } finally {
      // Release lock
      await this.releaseLock(lockKey, lockValue);
    }
  }
}
```

#### 3.3.8 Event Interactions

**Publishes:**
- `recurring.instance.created` - When new instance generated
- `recurring.pattern.updated` - When pattern changes
- `recurring.pattern.completed` - When pattern ends

**Subscribes To:**
- `task.completed` - Check if recurring pattern should generate next
- `task.deleted` - Handle parent task deletion

---

## 4. Event Schema Specification

### 4.1 Event Envelope (CloudEvents 1.0)

All events MUST follow the CloudEvents 1.0 specification:

```typescript
interface CloudEvent<T> {
  // Required Attributes
  specversion: '1.0';                    // CloudEvents version
  id: string;                            // Unique event ID (UUID v4)
  source: string;                        // Service identifier (e.g., "task-service")
  type: string;                          // Event type (e.g., "task.created")
  
  // Optional Attributes
  time?: string;                         // ISO 8601 timestamp
  datacontenttype?: string;              // MIME type (default: "application/json")
  dataschema?: string;                   // JSON Schema URL for data
  subject?: string;                      // Subject identifier
  traceparent?: string;                  // W3C trace context
  
  // Data
  data: T;                               // Event payload
}
```

### 4.2 Event Registry

| Event Type | Source | Topic | Schema Version | Retention |
|------------|--------|-------|----------------|-----------|
| task.created | task-service | task-events | 1.0.0 | 30 days |
| task.updated | task-service | task-events | 1.0.0 | 30 days |
| task.deleted | task-service | task-events | 1.0.0 | 30 days |
| task.completed | task-service | task-events | 1.0.0 | 30 days |
| task.priority_changed | task-service | task-events | 1.0.0 | 30 days |
| reminder.scheduled | reminder-service | reminder-events | 1.0.0 | 30 days |
| reminder.triggered | reminder-service | reminder-events | 1.0.0 | 30 days |
| reminder.acknowledged | reminder-service | reminder-events | 1.0.0 | 30 days |
| reminder.expired | reminder-service | reminder-events | 1.0.0 | 30 days |
| recurring.instance.created | recurring-service | recurring-events | 1.0.0 | 30 days |
| recurring.pattern.updated | recurring-service | recurring-events | 1.0.0 | 30 days |
| recurring.pattern.completed | recurring-service | recurring-events | 1.0.0 | 30 days |

### 4.3 Event Schemas

#### 4.3.1 Task Events

```typescript
// task.created
interface TaskCreatedEvent {
  specversion: '1.0';
  id: string;
  source: 'task-service';
  type: 'task.created';
  time: string;
  datacontenttype: 'application/json';
  data: {
    task_id: string;           // UUID v4
    title: string;
    priority: number;          // 0-3
    status: 'pending';
    due_date: string | null;   // ISO 8601
    tags: string[];
    user_id: string;           // UUID v4
    metadata: Record<string, any>;
  };
}

// task.updated
interface TaskUpdatedEvent {
  specversion: '1.0';
  id: string;
  source: 'task-service';
  type: 'task.updated';
  time: string;
  datacontenttype: 'application/json';
  data: {
    task_id: string;
    changes: {               // Changed fields
      field: string;
      old_value: any;
      new_value: any;
    }[];
    updated_at: string;
    user_id: string;
  };
}

// task.deleted
interface TaskDeletedEvent {
  specversion: '1.0';
  id: string;
  source: 'task-service';
  type: 'task.deleted';
  time: string;
  datacontenttype: 'application/json';
  data: {
    task_id: string;
    deleted_at: string;
    user_id: string;
    was_completed: boolean;
  };
}

// task.completed
interface TaskCompletedEvent {
  specversion: '1.0';
  id: string;
  source: 'task-service';
  type: 'task.completed';
  time: string;
  datacontenttype: 'application/json';
  data: {
    task_id: string;
    completed_at: string;
    user_id: string;
    time_to_complete_ms: number;
  };
}

// task.priority_changed
interface TaskPriorityChangedEvent {
  specversion: '1.0';
  id: string;
  source: 'task-service';
  type: 'task.priority_changed';
  time: string;
  datacontenttype: 'application/json';
  data: {
    task_id: string;
    old_priority: number;
    new_priority: number;
    changed_at: string;
    user_id: string;
  };
}
```

#### 4.3.2 Reminder Events

```typescript
// reminder.scheduled
interface ReminderScheduledEvent {
  specversion: '1.0';
  id: string;
  source: 'reminder-service';
  type: 'reminder.scheduled';
  time: string;
  datacontenttype: 'application/json';
  data: {
    reminder_id: string;
    task_id: string;
    reminder_time: string;    // ISO 8601
    channel: 'notification' | 'email' | 'push' | 'webhook';
    message: string;
    user_id: string;
  };
}

// reminder.triggered
interface ReminderTriggeredEvent {
  specversion: '1.0';
  id: string;
  source: 'reminder-service';
  type: 'reminder.triggered';
  time: string;
  datacontenttype: 'application/json';
  data: {
    reminder_id: string;
    task_id: string;
    triggered_at: string;
    channel: string;
    delivery_status: 'sent' | 'failed';
    user_id: string;
  };
}

// reminder.acknowledged
interface ReminderAcknowledgedEvent {
  specversion: '1.0';
  id: string;
  source: 'reminder-service';
  type: 'reminder.acknowledged';
  time: string;
  datacontenttype: 'application/json';
  data: {
    reminder_id: string;
    task_id: string;
    acknowledged_at: string;
    user_id: string;
    response_time_ms: number;
  };
}

// reminder.expired
interface ReminderExpiredEvent {
  specversion: '1.0';
  id: string;
  source: 'reminder-service';
  type: 'reminder.expired';
  time: string;
  datacontenttype: 'application/json';
  data: {
    reminder_id: string;
    task_id: string;
    expired_at: string;
    was_acknowledged: boolean;
    user_id: string;
  };
}
```

#### 4.3.3 Recurring Events

```typescript
// recurring.instance.created
interface RecurringInstanceCreatedEvent {
  specversion: '1.0';
  id: string;
  source: 'recurring-service';
  type: 'recurring.instance.created';
  time: string;
  datacontenttype: 'application/json';
  data: {
    pattern_id: string;
    instance_id: string;
    instance_number: number;
    due_date: string;
    user_id: string;
  };
}

// recurring.pattern.updated
interface RecurringPatternUpdatedEvent {
  specversion: '1.0';
  id: string;
  source: 'recurring-service';
  type: 'recurring.pattern.updated';
  time: string;
  datacontenttype: 'application/json';
  data: {
    pattern_id: string;
    task_id: string;
    changes: {
      field: string;
      old_value: any;
      new_value: any;
    }[];
    updated_at: string;
    user_id: string;
  };
}

// recurring.pattern.completed
interface RecurringPatternCompletedEvent {
  specversion: '1.0';
  id: string;
  source: 'recurring-service';
  type: 'recurring.pattern.completed';
  time: string;
  datacontenttype: 'application/json';
  data: {
    pattern_id: string;
    task_id: string;
    completion_reason: 'max_occurrences' | 'end_date' | 'manual';
    total_instances: number;
    completed_at: string;
    user_id: string;
  };
}
```

### 4.4 Validation Rules

```typescript
// Event validation schema (using Zod)
import { z } from 'zod';

const CloudEventSchema = z.object({
  specversion: z.literal('1.0'),
  id: z.string().uuid(),
  source: z.string().min(1),
  type: z.string().min(1),
  time: z.string().datetime().optional(),
  datacontenttype: z.literal('application/json').optional(),
  dataschema: z.string().url().optional(),
  subject: z.string().optional(),
  traceparent: z.string().optional(),
  data: z.record(z.any()),
});

// Validate event on publish
function validateEvent(event: unknown): ValidationResult {
  const result = CloudEventSchema.safeParse(event);
  
  if (!result.success) {
    return {
      valid: false,
      errors: result.error.errors.map(e => ({
        path: e.path.join('.'),
        message: e.message
      }))
    };
  }
  
  // Additional business rule validation
  if (!isValidEventType(result.data.type)) {
    return {
      valid: false,
      errors: [{ path: 'type', message: 'Unknown event type' }]
    };
  }
  
  return { valid: true };
}
```

### 4.5 Versioning Strategy

```typescript
// Event versioning approach
interface VersioningStrategy {
  // 1. Include version in event type
  eventType: 'task.created.v1' | 'task.created.v2';
  
  // 2. Include version in schema URL
  dataschema: 'https://api.phase5.io/schemas/task-created.v1.json';
  
  // 3. Backward compatibility rules
  compatibilityRules: {
    // ADDITIVE changes are backward compatible
    - Adding new optional fields ✓
    - Adding new event types ✓
    
    // BREAKING changes require new version
    - Removing fields → New version
    - Changing field types → New version
    - Changing field semantics → New version
  };
  
  // 4. Deprecation policy
  deprecationPolicy: {
    noticePeriod: '90 days',
    sunsetPeriod: '180 days',
    migrationGuide: true
  };
}
```

### 4.6 Topic Routing Logic

```yaml
# components/subscriptions.yaml
---
# Task Events Subscription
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
  metadata:
    rawPayload: "false"

---
# Recurring Service Task Events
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

---
# Task Service subscribes to completed events (for recurring)
apiVersion: dapr.io/v1alpha1
kind: Subscription
metadata:
  name: task-recurring-subscription
  namespace: phase5
spec:
  topic: recurring-events
  route: /events/recurring
  pubsubname: pubsub
  scopes:
    - task-service
```

---

## 5. API Specification

### 5.1 API Gateway Configuration

```yaml
# Traefik Dynamic Configuration
http:
  routers:
    task-service-router:
      rule: "PathPrefix(`/api/v1/tasks`)"
      service: task-service
      entryPoints:
        - websecure
      middlewares:
        - auth
        - rate-limit
        - cors
    
    reminder-service-router:
      rule: "PathPrefix(`/api/v1/reminders`)"
      service: reminder-service
      entryPoints:
        - websecure
      middlewares:
        - auth
        - rate-limit
    
    recurring-service-router:
      rule: "PathPrefix(`/api/v1/recurring`)"
      service: recurring-service
      entryPoints:
        - websecure
      middlewares:
        - auth
        - rate-limit

  middlewares:
    auth:
      forwardAuth:
        address: "http://auth-service:3000/validate"
        trustForwardHeader: true
    
    rate-limit:
      rateLimit:
        average: 100
        burst: 50
        period: 1m
    
    cors:
      headers:
        accessControlAllowMethods:
          - GET
          - POST
          - PUT
          - DELETE
        accessControlAllowHeaders:
          - Authorization
          - Content-Type
        accessControlAllowOriginList:
          - "*"
```

### 5.2 OpenAPI Specification

```yaml
# OpenAPI 3.0 Specification
openapi: 3.0.3
info:
  title: Phase V Task Management API
  version: 1.0.0
  description: RESTful API for task management platform

servers:
  - url: https://api.phase5.io/v1
    description: Production
  - url: https://staging-api.phase5.io/v1
    description: Staging
  - url: http://localhost:8080/v1
    description: Local Development

components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  
  schemas:
    Task:
      type: object
      required:
        - title
        - user_id
      properties:
        id:
          type: string
          format: uuid
        title:
          type: string
          minLength: 1
          maxLength: 255
        description:
          type: string
          maxLength: 5000
        priority:
          type: integer
          minimum: 0
          maximum: 3
          default: 0
        status:
          type: string
          enum: [pending, in_progress, completed, cancelled]
          default: pending
        due_date:
          type: string
          format: date-time
        created_at:
          type: string
          format: date-time
        updated_at:
          type: string
          format: date-time
        tags:
          type: array
          items:
            type: string
          maxItems: 10
        metadata:
          type: object
          additionalProperties: true
        user_id:
          type: string
          format: uuid

paths:
  /tasks:
    post:
      summary: Create a new task
      operationId: createTask
      tags:
        - Tasks
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateTaskRequest'
      responses:
        '201':
          description: Task created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Task'
        '400':
          description: Invalid request
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
        '401':
          description: Unauthorized
        '429':
          description: Rate limit exceeded
    
    get:
      summary: List tasks
      operationId: listTasks
      tags:
        - Tasks
      security:
        - bearerAuth: []
      parameters:
        - name: status
          in: query
          schema:
            type: string
            enum: [pending, in_progress, completed, cancelled]
        - name: priority
          in: query
          schema:
            type: integer
            minimum: 0
            maximum: 3
        - name: tags
          in: query
          schema:
            type: array
            items:
              type: string
        - name: due_before
          in: query
          schema:
            type: string
            format: date-time
        - name: due_after
          in: query
          schema:
            type: string
            format: date-time
        - name: sort
          in: query
          schema:
            type: string
            enum: [created_at, due_date, priority, title]
            default: created_at
        - name: order
          in: query
          schema:
            type: string
            enum: [asc, desc]
            default: desc
        - name: limit
          in: query
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 20
        - name: offset
          in: query
          schema:
            type: integer
            minimum: 0
            default: 0
      responses:
        '200':
          description: List of tasks
          content:
            application/json:
              schema:
                type: object
                properties:
                  tasks:
                    type: array
                    items:
                      $ref: '#/components/schemas/Task'
                  total:
                    type: integer
                  limit:
                    type: integer
                  offset:
                    type: integer

  /tasks/{id}:
    get:
      summary: Get task by ID
      operationId: getTask
      tags:
        - Tasks
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Task details
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Task'
        '404':
          description: Task not found
    
    put:
      summary: Update task
      operationId: updateTask
      tags:
        - Tasks
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateTaskRequest'
      responses:
        '200':
          description: Task updated
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Task'
        '404':
          description: Task not found
    
    delete:
      summary: Delete task
      operationId: deleteTask
      tags:
        - Tasks
      security:
        - bearerAuth: []
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '204':
          description: Task deleted
        '404':
          description: Task not found

  /tasks/search:
    get:
      summary: Search tasks
      operationId: searchTasks
      tags:
        - Tasks
      security:
        - bearerAuth: []
      parameters:
        - name: q
          in: query
          required: true
          schema:
            type: string
            minLength: 1
          description: Full-text search query
        - name: limit
          in: query
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 20
      responses:
        '200':
          description: Search results
          content:
            application/json:
              schema:
                type: object
                properties:
                  results:
                    type: array
                    items:
                      $ref: '#/components/schemas/Task'
                  total:
                    type: integer
```

---

## 6. Data Layer Specification

### 6.1 Database Schema

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For text search

-- ============================================
-- TASKS SCHEMA
-- ============================================

CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    priority INTEGER DEFAULT 0 CHECK (priority >= 0 AND priority <= 3),
    status VARCHAR(50) DEFAULT 'pending' 
        CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    due_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    deleted_at TIMESTAMP WITH TIME ZONE,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    user_id UUID NOT NULL,
    parent_id UUID REFERENCES tasks(id),
    
    -- Constraints
    CONSTRAINT valid_title_length CHECK (LENGTH(title) >= 1 AND LENGTH(title) <= 255),
    CONSTRAINT valid_description_length CHECK (description IS NULL OR LENGTH(description) <= 5000),
    CONSTRAINT valid_tags_count CHECK (array_length(tags, 1) IS NULL OR array_length(tags, 1) <= 10),
    CONSTRAINT valid_dates CHECK (
        completed_at IS NULL OR completed_at >= created_at
    )
);

-- Indexes for tasks
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority DESC, due_date ASC);
CREATE INDEX idx_tasks_due_date ON tasks(due_date) WHERE status != 'completed';
CREATE INDEX idx_tasks_created_at ON tasks(created_at DESC);
CREATE INDEX idx_tasks_tags ON tasks USING GIN(tags);
CREATE INDEX idx_tasks_metadata ON tasks USING GIN(metadata);
CREATE INDEX idx_tasks_search ON tasks USING GIN(title gin_trgm_ops, description gin_trgm_ops);
CREATE INDEX idx_tasks_parent ON tasks(parent_id) WHERE parent_id IS NOT NULL;

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tasks_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- REMINDERS SCHEMA
-- ============================================

CREATE TABLE reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    reminder_time TIMESTAMP WITH TIME ZONE NOT NULL,
    message TEXT NOT NULL,
    channel VARCHAR(50) DEFAULT 'notification'
        CHECK (channel IN ('notification', 'email', 'push', 'webhook')),
    status VARCHAR(50) DEFAULT 'pending'
        CHECK (status IN ('pending', 'sent', 'acknowledged', 'expired', 'failed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    triggered_at TIMESTAMP WITH TIME ZONE,
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    user_id UUID NOT NULL,
    metadata JSONB DEFAULT '{}',
    
    -- Constraints
    CONSTRAINT valid_message_length CHECK (LENGTH(message) >= 1 AND LENGTH(message) <= 1000)
);

-- Indexes for reminders
CREATE INDEX idx_reminders_task_id ON reminders(task_id);
CREATE INDEX idx_reminders_user_id ON reminders(user_id);
CREATE INDEX idx_reminders_status_time ON reminders(status, reminder_time);
CREATE INDEX idx_reminders_time ON reminders(reminder_time) WHERE status = 'pending';

-- ============================================
-- RECURRING PATTERNS SCHEMA
-- ============================================

CREATE TABLE recurring_patterns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    pattern_type VARCHAR(50) NOT NULL
        CHECK (pattern_type IN ('daily', 'weekly', 'monthly', 'yearly', 'custom')),
    cron_expression VARCHAR(100),
    interval INTEGER DEFAULT 1 CHECK (interval >= 1),
    days_of_week INTEGER[] CHECK (
        days_of_week IS NULL OR (
            array_length(days_of_week, 1) <= 7 AND
            ALL(days_of_week >= 0 AND days_of_week <= 6)
        )
    ),
    day_of_month INTEGER CHECK (day_of_month IS NULL OR (day_of_month >= 1 AND day_of_month <= 31)),
    month_of_year INTEGER CHECK (month_of_year IS NULL OR (month_of_year >= 1 AND month_of_year <= 12)),
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE,
    max_occurrences INTEGER CHECK (max_occurrences IS NULL OR max_occurrences >= 1),
    current_occurrence INTEGER DEFAULT 0 CHECK (current_occurrence >= 0),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    user_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_cron_for_custom CHECK (
        pattern_type != 'custom' OR cron_expression IS NOT NULL
    )
);

-- Indexes for recurring patterns
CREATE INDEX idx_recurring_task_id ON recurring_patterns(task_id);
CREATE INDEX idx_recurring_user_id ON recurring_patterns(user_id);
CREATE INDEX idx_recurring_active ON recurring_patterns(is_active) WHERE is_active = true;
CREATE INDEX idx_recurring_start_date ON recurring_patterns(start_date);

-- Trigger for updated_at
CREATE TRIGGER recurring_patterns_updated_at
    BEFORE UPDATE ON recurring_patterns
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- EXCEPTIONS SCHEMA (for recurring patterns)
-- ============================================

CREATE TABLE recurring_exceptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pattern_id UUID REFERENCES recurring_patterns(id) ON DELETE CASCADE,
    instance_date TIMESTAMP WITH TIME ZONE NOT NULL,
    modification VARCHAR(50) NOT NULL
        CHECK (modification IN ('skip', 'modify', 'complete')),
    modified_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_id UUID NOT NULL
);

-- Indexes for exceptions
CREATE INDEX idx_exceptions_pattern_id ON recurring_exceptions(pattern_id);
CREATE INDEX idx_exceptions_instance_date ON recurring_exceptions(instance_date);

-- ============================================
-- AUDIT LOGS SCHEMA
-- ============================================

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(50) NOT NULL
        CHECK (entity_type IN ('task', 'reminder', 'recurring_pattern', 'user')),
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL
        CHECK (action IN ('create', 'update', 'delete', 'complete', 'acknowledge')),
    old_value JSONB,
    new_value JSONB,
    user_id UUID,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'
);

-- Indexes for audit logs
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_action ON audit_logs(action);

-- Partition audit_logs by month (for large datasets)
-- CREATE TABLE audit_logs_2026_02 PARTITION OF audit_logs
--     FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');

-- ============================================
-- EVENT STORE SCHEMA (for event sourcing)
-- ============================================

CREATE TABLE event_store (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(100) NOT NULL,
    aggregate_type VARCHAR(50) NOT NULL,
    aggregate_id UUID NOT NULL,
    sequence_number BIGINT NOT NULL,
    event_data JSONB NOT NULL,
    metadata JSONB DEFAULT '{}',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure sequence is unique per aggregate
    CONSTRAINT unique_aggregate_sequence 
        UNIQUE (aggregate_type, aggregate_id, sequence_number)
);

-- Indexes for event store
CREATE INDEX idx_event_store_aggregate ON event_store(aggregate_type, aggregate_id);
CREATE INDEX idx_event_store_type ON event_store(event_type);
CREATE INDEX idx_event_store_timestamp ON event_store(timestamp DESC);

-- ============================================
-- USER PREFERENCES SCHEMA
-- ============================================

CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL,
    default_reminder_channel VARCHAR(50) DEFAULT 'notification',
    default_reminder_offset_hours INTEGER DEFAULT 24,
    timezone VARCHAR(50) DEFAULT 'UTC',
    locale VARCHAR(10) DEFAULT 'en-US',
    notification_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- SEED DATA
-- ============================================

-- Insert default user preferences template
INSERT INTO user_preferences (user_id, default_reminder_channel, default_reminder_offset_hours)
VALUES ('00000000-0000-0000-0000-000000000000', 'notification', 24)
ON CONFLICT (user_id) DO NOTHING;
```

### 6.2 Data Access Layer

```typescript
// Repository pattern for data access
interface TaskRepository {
  findById(id: string): Promise<Task | null>;
  findByUserId(userId: string, filters: TaskFilters): Promise<Task[]>;
  create(task: CreateTaskDTO): Promise<Task>;
  update(id: string, updates: UpdateTaskDTO): Promise<Task | null>;
  delete(id: string): Promise<void>;
  search(userId: string, query: string, limit: number): Promise<Task[]>;
}

// Implementation with connection pooling
class PostgreSQLTaskRepository implements TaskRepository {
  private pool: Pool;
  
  constructor(pool: Pool) {
    this.pool = pool;
  }
  
  async findById(id: string): Promise<Task | null> {
    const query = 'SELECT * FROM tasks WHERE id = $1 AND deleted_at IS NULL';
    const result = await this.pool.query(query, [id]);
    return result.rows[0] || null;
  }
  
  async findByUserId(
    userId: string, 
    filters: TaskFilters
  ): Promise<Task[]> {
    const conditions = ['user_id = $1', 'deleted_at IS NULL'];
    const values: any[] = [userId];
    let paramIndex = 2;
    
    if (filters.status) {
      conditions.push(`status = $${paramIndex++}`);
      values.push(filters.status);
    }
    
    if (filters.priority !== undefined) {
      conditions.push(`priority = $${paramIndex++}`);
      values.push(filters.priority);
    }
    
    if (filters.dueBefore) {
      conditions.push(`due_date <= $${paramIndex++}`);
      values.push(filters.dueBefore);
    }
    
    const whereClause = conditions.join(' AND ');
    const orderBy = `ORDER BY ${filters.sort || 'created_at'} ${filters.order || 'DESC'}`;
    const limit = `LIMIT ${Math.min(filters.limit || 20, 100)}`;
    const offset = `OFFSET ${filters.offset || 0}`;
    
    const query = `
      SELECT * FROM tasks 
      WHERE ${whereClause}
      ${orderBy}
      ${limit}
      ${offset}
    `;
    
    const result = await this.pool.query(query, values);
    return result.rows;
  }
  
  async create(dto: CreateTaskDTO): Promise<Task> {
    const query = `
      INSERT INTO tasks (title, description, priority, due_date, tags, metadata, user_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const values = [
      dto.title,
      dto.description || null,
      dto.priority || 0,
      dto.dueDate || null,
      dto.tags || [],
      dto.metadata || {},
      dto.userId
    ];
    
    const result = await this.pool.query(query, values);
    return result.rows[0];
  }
  
  // ... other methods
}
```

### 6.3 Caching Strategy

```typescript
// Multi-level caching strategy
interface CacheConfig {
  // L1: In-memory cache (per service instance)
  l1: {
    enabled: true;
    maxSize: 1000;  // entries
    ttlMs: 60000;   // 1 minute
  };
  
  // L2: Redis cache (shared across instances)
  l2: {
    enabled: true;
    ttlMs: 300000;  // 5 minutes
    prefix: 'cache:';
  };
}

class CachedTaskRepository implements TaskRepository {
  private l1Cache: Map<string, CachedEntry>;
  private l2Cache: Redis;
  
  async findById(id: string): Promise<Task | null> {
    const cacheKey = `task:${id}`;
    
    // Check L1 cache
    const l1Entry = this.l1Cache.get(cacheKey);
    if (l1Entry && l1Entry.expiresAt > Date.now()) {
      return l1Entry.data as Task;
    }
    
    // Check L2 cache
    const l2Data = await this.l2Cache.get(`cache:${cacheKey}`);
    if (l2Data) {
      const task = JSON.parse(l2Data);
      // Populate L1
      this.l1Cache.set(cacheKey, {
        data: task,
        expiresAt: Date.now() + 60000
      });
      return task;
    }
    
    // Cache miss - query database
    const task = await this.repository.findById(id);
    
    if (task) {
      // Populate both caches
      this.l1Cache.set(cacheKey, {
        data: task,
        expiresAt: Date.now() + 60000
      });
      await this.l2Cache.setex(
        `cache:${cacheKey}`,
        300,
        JSON.stringify(task)
      );
    }
    
    return task;
  }
  
  async update(id: string, updates: UpdateTaskDTO): Promise<Task | null> {
    // Invalidate caches on update
    await this.invalidateCache(id);
    
    return this.repository.update(id, updates);
  }
  
  private async invalidateCache(taskId: string): Promise<void> {
    const cacheKey = `task:${taskId}`;
    this.l1Cache.delete(cacheKey);
    await this.l2Cache.del(`cache:${cacheKey}`);
  }
}
```

---

## 7. Infrastructure Specification

### 7.1 Container Structure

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

# Expose port
EXPOSE 3001

# Start with dumb-init
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
```

### 7.2 Resource Limits

```yaml
# Kubernetes Resource Configuration
apiVersion: apps/v1
kind: Deployment
metadata:
  name: task-service
spec:
  template:
    spec:
      containers:
      - name: task-service
        image: phase5/task-service:1.0.0
        resources:
          requests:
            cpu: "100m"      # 0.1 CPU cores
            memory: "128Mi"  # 128 MB
          limits:
            cpu: "500m"      # 0.5 CPU cores
            memory: "512Mi"  # 512 MB
        livenessProbe:
          httpGet:
            path: /healthz
            port: 3001
          initialDelaySeconds: 10
          periodSeconds: 10
          timeoutSeconds: 3
          failureThreshold: 3
        readinessProbe:
          httpGet:
            path: /readyz
            port: 3001
          initialDelaySeconds: 5
          periodSeconds: 5
          timeoutSeconds: 3
          failureThreshold: 3
```

### 7.3 Autoscaling Policies

```yaml
# Horizontal Pod Autoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: task-service-hpa
  namespace: phase5
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: task-service
  minReplicas: 2
  maxReplicas: 10
  
  metrics:
  # CPU-based scaling
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  
  # Memory-based scaling
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  
  # Custom metric: requests per second
  - type: Pods
    pods:
      metric:
        name: http_requests_per_second
      target:
        type: AverageValue
        averageValue: "100"
  
  # Behavior tuning
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300  # 5 minutes
      policies:
      - type: Percent
        value: 10
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
      - type: Percent
        value: 100
        periodSeconds: 15
      - type: Pods
        value: 4
        periodSeconds: 15
      selectPolicy: Max
```

### 7.4 Deployment Manifests

```yaml
# k8s/production/task-service-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: task-service
  namespace: phase5
  labels:
    app: task-service
    version: v1.0.0
spec:
  replicas: 2
  selector:
    matchLabels:
      app: task-service
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: task-service
        version: v1.0.0
      annotations:
        prometheus.io/scrape: "true"
        prometheus.io/port: "3001"
        prometheus.io/path: "/metrics"
    spec:
      serviceAccountName: task-service-sa
      securityContext:
        runAsNonRoot: true
        runAsUser: 1001
        fsGroup: 1001
      containers:
      - name: task-service
        image: phase5/task-service:1.0.0
        imagePullPolicy: Always
        ports:
        - name: http
          containerPort: 3001
          protocol: TCP
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "3001"
        - name: DAPR_HTTP_PORT
          value: "3500"
        - name: LOG_LEVEL
          value: "info"
        envFrom:
        - configMapRef:
            name: task-service-config
        - secretRef:
            name: task-service-secrets
        resources:
          requests:
            cpu: "100m"
            memory: "128Mi"
          limits:
            cpu: "500m"
            memory: "512Mi"
        livenessProbe:
          httpGet:
            path: /healthz
            port: http
          initialDelaySeconds: 10
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /readyz
            port: http
          initialDelaySeconds: 5
          periodSeconds: 5
        volumeMounts:
        - name: tmp
          mountPath: /tmp
      - name: daprd
        image: daprio/daprd:1.12.0
        args:
        - "--app-id"
        - "task-service"
        - "--app-port"
        - "3001"
        - "--dapr-http-port"
        - "3500"
        - "--config"
        - "dapr-config"
        - "--components-path"
        - "/components"
        - "--placement-host-address"
        - "dapr-placement:50005"
        env:
        - name: NAMESPACE
          valueFrom:
            fieldRef:
              fieldPath: metadata.namespace
        ports:
        - name: http
          containerPort: 3500
          protocol: TCP
        - name: grpc
          containerPort: 50001
          protocol: TCP
        resources:
          requests:
            cpu: "50m"
            memory: "50Mi"
          limits:
            cpu: "200m"
            memory: "200Mi"
        volumeMounts:
        - name: components
          mountPath: /components
      volumes:
      - name: tmp
        emptyDir: {}
      - name: components
        configMap:
          name: dapr-components
      affinity:
        podAntiAffinity:
          preferredDuringSchedulingIgnoredDuringExecution:
          - weight: 100
            podAffinityTerm:
              labelSelector:
                matchLabels:
                  app: task-service
              topologyKey: kubernetes.io/hostname
      topologySpreadConstraints:
      - maxSkew: 1
        topologyKey: topology.kubernetes.io/zone
        whenUnsatisfiable: ScheduleAnyway
        labelSelector:
          matchLabels:
            app: task-service
```

### 7.5 Networking Rules

```yaml
# Kubernetes Network Policy
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: task-service-network-policy
  namespace: phase5
spec:
  podSelector:
    matchLabels:
      app: task-service
  policyTypes:
  - Ingress
  - Egress
  ingress:
  # Allow from API Gateway
  - from:
    - namespaceSelector:
        matchLabels:
          name: ingress-nginx
    - podSelector:
        matchLabels:
          app: traefik
    ports:
    - protocol: TCP
      port: 3001
  # Allow from Dapr sidecar (same pod)
  - from:
    - podSelector:
        matchLabels:
          app: task-service
    ports:
    - protocol: TCP
      port: 3001
  egress:
  # Allow to Dapr sidecar
  - to:
    - podSelector:
        matchLabels:
          app: task-service
    ports:
    - protocol: TCP
      port: 3500
  # Allow to PostgreSQL
  - to:
    - podSelector:
        matchLabels:
          app: postgresql
    ports:
    - protocol: TCP
      port: 5432
  # Allow to Redis
  - to:
    - podSelector:
        matchLabels:
          app: redis
    ports:
    - protocol: TCP
      port: 6379
  # Allow DNS
  - to:
    - namespaceSelector: {}
      podSelector:
        matchLabels:
          k8s-app: kube-dns
    ports:
    - protocol: UDP
      port: 53
```

### 7.6 Service Discovery

```yaml
# Kubernetes Service
apiVersion: v1
kind: Service
metadata:
  name: task-service
  namespace: phase5
  labels:
    app: task-service
spec:
  type: ClusterIP
  ports:
  - port: 80
    targetPort: 3001
    protocol: TCP
    name: http
  selector:
    app: task-service
---
# Dapr Service (for Dapr-to-Dapr communication)
apiVersion: v1
kind: Service
metadata:
  name: task-service-dapr
  namespace: phase5
  labels:
    app: task-service
    app.dapr.io/enabled: "true"
    app.dapr.io/app-id: task-service
    app.dapr.io/app-port: "3001"
spec:
  type: ClusterIP
  ports:
  - port: 80
    targetPort: 3500
    protocol: TCP
    name: http
  - port: 50001
    targetPort: 50001
    protocol: TCP
    name: grpc
  selector:
    app: task-service
```

### 7.7 Configuration Injection

```yaml
# ConfigMap
apiVersion: v1
kind: ConfigMap
metadata:
  name: task-service-config
  namespace: phase5
data:
  NODE_ENV: "production"
  LOG_LEVEL: "info"
  LOG_FORMAT: "json"
  DAPR_APP_ID: "task-service"
  DAPR_HTTP_PORT: "3500"
  CACHE_ENABLED: "true"
  CACHE_TTL_SECONDS: "300"
  RATE_LIMIT_ENABLED: "true"
  RATE_LIMIT_MAX_REQUESTS: "100"
  RATE_LIMIT_WINDOW_SECONDS: "60"
---
# Secret
apiVersion: v1
kind: Secret
metadata:
  name: task-service-secrets
  namespace: phase5
type: Opaque
stringData:
  DATABASE_URL: "postgresql://user:password@postgresql:5432/taskdb"
  JWT_SECRET: "super-secret-key-change-in-production"
  API_KEY: "api-key-for-external-services"
```

---

## 8. Distributed Runtime Integration

### 8.1 Dapr Components Configuration

#### 8.1.1 Pub/Sub Component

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
    value: "redis-master:6379"
  - name: redisPassword
    secretKeyRef:
      name: redis-secret
      key: password
  - name: consumerID
    value: "{app-id}"
  - name: enableTLS
    value: "false"
  - name: redeliverInterval
    value: "5s"
  - name: redeliverMaxTimes
    value: "3"
  - name: queueDepth
    value: "10000"
scopes:
- task-service
- reminder-service
- recurring-service
```

#### 8.1.2 State Store Component

```yaml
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
    secretKeyRef:
      name: postgres-secret
      key: connectionString
  - name: maxOpenConns
    value: "20"
  - name: maxIdleConns
    value: "5"
  - name: connMaxLifetime
    value: "5m"
scopes:
- task-service
- reminder-service
- recurring-service
```

#### 8.1.3 Cron Binding for Recurring Tasks

```yaml
# components/cron-binding.yaml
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
    value: "0 * * * *"  # Every hour at minute 0
  - name: direction
    value: "input"
scopes:
- recurring-service
---
# Subscription for cron events
apiVersion: dapr.io/v1alpha1
kind: Subscription
metadata:
  name: cron-subscription
  namespace: phase5
spec:
  topic: cron-trigger
  route: /cron/execute
  pubsubname: cron-trigger
  scopes:
  - recurring-service
```

#### 8.1.4 Secret Store Component

```yaml
# components/secret-store.yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kubernetes-secrets
  namespace: phase5
spec:
  type: secretstores.kubernetes
  version: v1
  metadata:
  - name: namespace
    value: "phase5"
scopes:
- task-service
- reminder-service
- recurring-service
```

### 8.2 Service Invocation

```typescript
// Using Dapr for inter-service communication
import { DaprClient } from '@dapr/dapr';

const client = new DaprClient('127.0.0.1', '3500');

// Invoke another service
async function createReminder(task: Task): Promise<void> {
  const result = await client.invoker.invoke(
    'reminder-service',  // Target service
    'post',              // HTTP method
    'reminders',         // Method/path
    {
      task_id: task.id,
      reminder_time: calculateReminderTime(task),
      message: `Reminder: ${task.title}`,
      channel: 'notification'
    }
  );
}

// With retry policy
const result = await client.invoker.invoke(
  'reminder-service',
  'post',
  'reminders',
  data,
  {
    headers: {
      'X-Dapr-Retry-Count': '3',
      'X-Dapr-Timeout': '5000'
    }
  }
);
```

### 8.3 Environment Configuration

```yaml
# Local Development (.env.local)
NODE_ENV=development
PORT=3001
DAPR_HTTP_PORT=3500
LOG_LEVEL=debug
LOG_FORMAT=pretty
DATABASE_URL=postgresql://admin:password@localhost:5432/phase5
REDIS_URL=redis://localhost:6379
JWT_SECRET=dev-secret-key-change-in-production
ENABLE_TRACING=true
TRACING_EXPORTER=jaeger
JAEGER_ENDPOINT=http://localhost:14268/api/traces

# Staging (.env.staging)
NODE_ENV=staging
PORT=3001
DAPR_HTTP_PORT=3500
LOG_LEVEL=info
LOG_FORMAT=json
DATABASE_URL=postgresql://admin:${DB_PASSWORD}@staging-db:5432/phase5
REDIS_URL=redis://staging-redis:6379
JWT_SECRET=${JWT_SECRET}
ENABLE_TRACING=true
TRACING_EXPORTER=jaeger
JAEGER_ENDPOINT=http://jaeger.observability:14268/api/traces

# Production (.env.production)
NODE_ENV=production
PORT=3001
DAPR_HTTP_PORT=3500
LOG_LEVEL=warn
LOG_FORMAT=json
DATABASE_URL=postgresql://admin:${DB_PASSWORD}@prod-db:5432/phase5
REDIS_URL=redis://prod-redis:6379
JWT_SECRET=${JWT_SECRET}
ENABLE_TRACING=true
TRACING_EXPORTER=zipkin
ZIPKIN_ENDPOINT=http://zipkin.observability:9411/api/v2/spans
```

---

## 9. Advanced Features Specification

### 9.1 Search Indexing Behavior

```typescript
// Full-text search implementation
interface SearchEngine {
  /**
   * Index task for full-text search
   */
  async indexTask(task: Task): Promise<void> {
    const searchVector = this.buildSearchVector(task);
    
    await this.pool.query(`
      UPDATE tasks 
      SET search_vector = $1 
      WHERE id = $2
    `, [searchVector, task.id]);
  }
  
  /**
   * Build tsvector for PostgreSQL full-text search
   */
  buildSearchVector(task: Task): string {
    const vectors: string[] = [];
    
    // Title (highest weight)
    vectors.push(`setweight(to_tsvector('english', '${task.title}'), 'A')`);
    
    // Description (medium weight)
    if (task.description) {
      vectors.push(`setweight(to_tsvector('english', '${task.description}'), 'B')`);
    }
    
    // Tags (low weight)
    if (task.tags && task.tags.length > 0) {
      vectors.push(`setweight(to_tsvector('english', '${task.tags.join(' ')}'), 'C')`);
    }
    
    return vectors.join(' || ');
  }
  
  /**
   * Search tasks with ranking
   */
  async search(
    userId: string,
    query: string,
    options: SearchOptions
  ): Promise<SearchResult[]> {
    const searchQuery = this.normalizeQuery(query);
    
    const sql = `
      SELECT 
        id,
        title,
        description,
        priority,
        status,
        due_date,
        ts_rank(search_vector, websearch_to_tsquery('english', $1)) AS rank
      FROM tasks
      WHERE user_id = $2
        AND deleted_at IS NULL
        AND search_vector @@ websearch_to_tsquery('english', $1)
      ORDER BY rank DESC
      LIMIT $3
      OFFSET $4
    `;
    
    const result = await this.pool.query(sql, [
      searchQuery,
      userId,
      options.limit || 20,
      options.offset || 0
    ]);
    
    return result.rows;
  }
}
```

### 9.2 Filtering Parameters

```typescript
// Advanced filtering specification
interface TaskFilters {
  // Basic filters
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority?: number | number[];  // Single or range
  
  // Date filters
  dueBefore?: string;  // ISO 8601
  dueAfter?: string;
  createdBefore?: string;
  createdAfter?: string;
  
  // Tag filters
  tags?: string[];           // Must have all tags
  anyTags?: string[];        // Must have any tag
  excludeTags?: string[];    // Must not have these tags
  
  // Metadata filters
  metadata?: Record<string, any>;
  
  // Recurring filters
  isRecurring?: boolean;
  recurringPatternId?: string;
  
  // Pagination
  limit?: number;
  offset?: number;
  
  // Sorting
  sort?: 'created_at' | 'due_date' | 'priority' | 'title' | 'updated_at';
  order?: 'asc' | 'desc';
}

// Filter implementation
async function applyFilters(
  query: QueryBuilder,
  filters: TaskFilters,
  userId: string
): Promise<QueryBuilder> {
  let paramIndex = 1;
  
  // Status filter
  if (filters.status) {
    query.andWhere('status = $' + paramIndex++, filters.status);
  }
  
  // Priority filter (single or range)
  if (Array.isArray(filters.priority)) {
    query.andWhere('priority = ANY($' + paramIndex + ')', [filters.priority]);
    paramIndex++;
  } else if (filters.priority !== undefined) {
    query.andWhere('priority = $' + paramIndex++, filters.priority);
  }
  
  // Due date filters
  if (filters.dueBefore) {
    query.andWhere('due_date <= $' + paramIndex++, filters.dueBefore);
  }
  if (filters.dueAfter) {
    query.andWhere('due_date >= $' + paramIndex++, filters.dueAfter);
  }
  
  // Tag filters
  if (filters.tags && filters.tags.length > 0) {
    query.andWhere('tags @> $' + paramIndex++, [filters.tags]);
  }
  if (filters.anyTags && filters.anyTags.length > 0) {
    query.andWhere('tags && $' + paramIndex++, [filters.anyTags]);
  }
  if (filters.excludeTags && filters.excludeTags.length > 0) {
    query.andWhere('NOT tags && $' + paramIndex++, [filters.excludeTags]);
  }
  
  // User filter (always applied)
  query.andWhere('user_id = $' + paramIndex++, userId);
  
  // Soft delete filter (always applied)
  query.andWhere('deleted_at IS NULL');
  
  return query;
}
```

### 9.3 Sorting Priorities

```typescript
// Sorting specification
interface SortConfig {
  // Default sort
  default: {
    field: 'created_at';
    order: 'desc';
  };
  
  // Available sort fields
  fields: {
    created_at: {
      description: 'Sort by creation time';
      allowedOrders: ['asc', 'desc'];
      defaultOrder: 'desc';
    };
    due_date: {
      description: 'Sort by due date (nulls last)';
      allowedOrders: ['asc', 'desc'];
      defaultOrder: 'asc';
      nullHandling: 'last';
    };
    priority: {
      description: 'Sort by priority';
      allowedOrders: ['asc', 'desc'];
      defaultOrder: 'desc';
    };
    title: {
      description: 'Sort alphabetically by title';
      allowedOrders: ['asc', 'desc'];
      defaultOrder: 'asc';
    };
    updated_at: {
      description: 'Sort by last update time';
      allowedOrders: ['asc', 'desc'];
      defaultOrder: 'desc';
    };
  };
  
  // Multi-field sorting
  multiField: {
    enabled: true;
    maxFields: 3;
    separator: ',';  // e.g., "priority:desc,due_date:asc"
  };
}

// Sort implementation
function buildOrderBy(
  sortFields: string | string[],
  order: 'asc' | 'desc'
): string {
  if (typeof sortFields === 'string') {
    return `ORDER BY ${sortFields} ${order}`;
  }
  
  const orderClauses = sortFields.map(field => {
    const [fieldName, fieldOrder = order] = field.split(':');
    return `${fieldName} ${fieldOrder}`;
  });
  
  return `ORDER BY ${orderClauses.join(', ')}`;
}
```

### 9.4 Real-time Synchronization Triggers

```typescript
// WebSocket-based real-time sync
interface RealtimeSyncConfig {
  // Connection settings
  connection: {
    path: '/ws/sync';
    heartbeatInterval: 30000;  // 30 seconds
    reconnectDelay: 5000;      // 5 seconds
    maxReconnectAttempts: 10;
  };
  
  // Subscription channels
  channels: {
    tasks: 'user:{userId}:tasks';
    reminders: 'user:{userId}:reminders';
    recurring: 'user:{userId}:recurring';
  };
  
  // Event types to broadcast
  broadcastEvents: [
    'task.created',
    'task.updated',
    'task.deleted',
    'task.completed',
    'reminder.triggered',
    'recurring.instance.created'
  ];
}

// WebSocket server implementation
class RealtimeSyncServer {
  private wss: WebSocket.Server;
  private connections: Map<string, WebSocket[]>;  // userId -> connections
  
  async broadcastEvent(event: CloudEvent): Promise<void> {
    const userId = event.data.user_id;
    const channel = this.getChannelForEvent(event.type);
    
    const userConnections = this.connections.get(userId) || [];
    
    for (const ws of userConnections) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'event',
          channel,
          event
        }));
      }
    }
  }
  
  private getChannelForEvent(eventType: string): string {
    if (eventType.startsWith('task.')) {
      return 'tasks';
    } else if (eventType.startsWith('reminder.')) {
      return 'reminders';
    } else if (eventType.startsWith('recurring.')) {
      return 'recurring';
    }
    return 'default';
  }
}
```

---

## 10. Reliability Mechanisms

### 10.1 Retry Policies

```typescript
// Retry configuration
interface RetryConfig {
  // Basic retry
  maxRetries: 3;
  initialDelayMs: 100;
  maxDelayMs: 5000;
  factor: 2;  // Exponential backoff multiplier
  
  // Retryable errors
  retryableErrors: [
    'ECONNRESET',
    'ETIMEDOUT',
    'ECONNREFUSED',
    'EAI_AGAIN',
    'SocketHangUp'
  ];
  
  // Non-retryable errors
  nonRetryableErrors: [
    'ValidationError',
    'AuthenticationError',
    'AuthorizationError',
    'NotFoundError'
  ];
}

// Retry implementation with decorators
function WithRetry(config: RetryConfig = defaultRetryConfig) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;
    
    descriptor.value = async function (...args: any[]) {
      let lastError: Error;
      
      for (let attempt = 1; attempt <= config.maxRetries; attempt++) {
        try {
          return await originalMethod.apply(this, args);
        } catch (error) {
          lastError = error;
          
          // Check if error is retryable
          if (!config.retryableErrors.includes(error.code)) {
            throw error;
          }
          
          // Don't retry on last attempt
          if (attempt === config.maxRetries) {
            break;
          }
          
          // Calculate delay with exponential backoff + jitter
          const delay = Math.min(
            config.initialDelayMs * Math.pow(config.factor, attempt - 1),
            config.maxDelayMs
          );
          const jitter = Math.random() * 0.1 * delay;
          
          logger.warn({
            attempt,
            error: error.message,
            delay: delay + jitter
          }, 'Retrying operation');
          
          await sleep(delay + jitter);
        }
      }
      
      throw lastError;
    };
    
    return descriptor;
  };
}
```

### 10.2 Dead Letter Handling

```typescript
// Dead Letter Queue configuration
interface DLQConfig {
  // Queue settings
  topic: 'dead-letter-queue';
  maxRetries: 3;
  
  // Alerting
  alertThreshold: 10;  // Alert after N failures
  alertChannel: 'slack' | 'email' | 'pagerduty';
  
  // Retention
  retentionDays: 30;
  
  // Replay
  replayEnabled: true;
  replayMaxBatchSize: 100;
}

// DLQ implementation
class DeadLetterHandler {
  async handleFailedEvent(
    event: CloudEvent,
    error: Error,
    context: EventContext
  ): Promise<void> {
    const dlqEvent: DLQEvent = {
      id: generateUUID(),
      originalEvent: event,
      error: {
        message: error.message,
        stack: error.stack,
        code: error.code
      },
      context: {
        service: context.service,
        topic: context.topic,
        attempt: context.attempt,
        timestamp: new Date().toISOString()
      },
      receivedAt: new Date().toISOString()
    };
    
    // Publish to DLQ
    await this.publishToDLQ(dlqEvent);
    
    // Increment failure counter
    const failureCount = await this.incrementFailureCounter();
    
    // Alert if threshold exceeded
    if (failureCount >= this.config.alertThreshold) {
      await this.sendAlert({
        type: 'DLQ_THRESHOLD_EXCEEDED',
        message: `DLQ failure count (${failureCount}) exceeded threshold (${this.config.alertThreshold})`,
        severity: 'high'
      });
    }
  }
  
  async replayEvents(batchSize: number = 100): Promise<ReplayResult> {
    const events = await this.getDLQEvents(batchSize);
    const results: ReplayResult = {
      total: events.length,
      successful: 0,
      failed: 0,
      errors: []
    };
    
    for (const dlqEvent of events) {
      try {
        await this.republishEvent(dlqEvent.originalEvent);
        await this.removeDLQEvent(dlqEvent.id);
        results.successful++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          eventId: dlqEvent.id,
          error: error.message
        });
      }
    }
    
    return results;
  }
}
```

### 10.3 Timeout Strategies

```typescript
// Timeout configuration
interface TimeoutConfig {
  // Operation timeouts
  databaseQuery: 5000;      // 5 seconds
  eventPublish: 3000;       // 3 seconds
  externalApi: 10000;       // 10 seconds
  serviceInvocation: 5000;  // 5 seconds
  
  // Connection timeouts
  connectionTimeout: 5000;
  idleTimeout: 30000;
  
  // Request timeouts
  requestTimeout: 30000;    // 30 seconds total
}

// Timeout wrapper
function WithTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number,
  operationName: string
): Promise<T> {
  return Promise.race([
    operation,
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(new TimeoutError(`${operationName} timed out after ${timeoutMs}ms`)),
        timeoutMs
      )
    )
  ]);
}

// Usage example
async function createTaskWithTimeout(taskData: CreateTaskDTO): Promise<Task> {
  return WithTimeout(
    this.taskRepository.create(taskData),
    this.config.timeouts.databaseQuery,
    'createTask'
  );
}
```

### 10.4 Circuit Breakers

```typescript
// Circuit Breaker implementation
interface CircuitBreakerConfig {
  failureThreshold: 5;      // Open after N failures
  successThreshold: 2;      // Close after N successes in half-open
  timeout: 30000;           // Half-open after 30 seconds
  monitoringWindow: 10000;  // 10 second window for rate calculation
  failureRateThreshold: 0.5; // 50% failure rate triggers open
}

enum CircuitState {
  CLOSED = 'CLOSED',      // Normal operation
  OPEN = 'OPEN',          // Failing fast
  HALF_OPEN = 'HALF_OPEN' // Testing recovery
}

class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount: number = 0;
  private successCount: number = 0;
  private lastFailureTime: number = 0;
  private nextAttempt: number = 0;
  
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (Date.now() < this.nextAttempt) {
        throw new CircuitOpenError('Circuit breaker is open');
      }
      this.state = CircuitState.HALF_OPEN;
    }
    
    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  private onSuccess(): void {
    if (this.state === CircuitState.HALF_OPEN) {
      this.successCount++;
      if (this.successCount >= this.config.successThreshold) {
        this.reset();
      }
    } else {
      this.failureCount = 0;
    }
  }
  
  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.state === CircuitState.HALF_OPEN) {
      this.open();
    } else if (this.failureCount >= this.config.failureThreshold) {
      this.open();
    }
  }
  
  private open(): void {
    this.state = CircuitState.OPEN;
    this.nextAttempt = Date.now() + this.config.timeout;
  }
  
  private reset(): void {
    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
  }
}
```

### 10.5 Health Checks

```typescript
// Health check endpoints
interface HealthCheckConfig {
  // Liveness probe
  liveness: {
    path: '/healthz';
    port: 3001;
    interval: 10000;
    timeout: 3000;
    failureThreshold: 3;
  };
  
  // Readiness probe
  readiness: {
    path: '/readyz';
    port: 3001;
    interval: 5000;
    timeout: 3000;
    failureThreshold: 3;
  };
  
  // Startup probe
  startup: {
    path: '/healthz/startup';
    port: 3001;
    failureThreshold: 30;
    periodSeconds: 10;
  };
}

// Health check implementation
class HealthController {
  // Liveness - is the service running?
  async liveness(): Promise<HealthResponse> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'task-service',
      version: '1.0.0'
    };
  }
  
  // Readiness - can the service accept traffic?
  async readiness(): Promise<HealthResponse> {
    const checks: HealthCheck[] = [];
    
    // Check database connection
    const dbCheck = await this.checkDatabase();
    checks.push(dbCheck);
    
    // Check Redis connection
    const redisCheck = await this.checkRedis();
    checks.push(redisCheck);
    
    // Check Dapr connectivity
    const daprCheck = await this.checkDapr();
    checks.push(daprCheck);
    
    const allHealthy = checks.every(c => c.status === 'healthy');
    
    return {
      status: allHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'task-service',
      checks
    };
  }
  
  private async checkDatabase(): Promise<HealthCheck> {
    try {
      await this.pool.query('SELECT 1');
      return {
        name: 'database',
        status: 'healthy',
        latency: Date.now()
      };
    } catch (error) {
      return {
        name: 'database',
        status: 'unhealthy',
        error: error.message
      };
    }
  }
  
  private async checkRedis(): Promise<HealthCheck> {
    try {
      await this.redis.ping();
      return {
        name: 'redis',
        status: 'healthy',
        latency: Date.now()
      };
    } catch (error) {
      return {
        name: 'redis',
        status: 'unhealthy',
        error: error.message
      };
    }
  }
}
```

### 10.6 Logging Formats

```typescript
// Structured logging configuration
interface LoggingConfig {
  // Format
  format: 'json' | 'pretty';
  
  // Levels
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    debug: 3,
    trace: 4
  };
  
  // Default level
  defaultLevel: 'info';
  
  // Output
  output: {
    console: true;
    file: false;
    filePath: '/var/log/task-service/app.log';
  };
  
  // Correlation
  correlation: {
    enabled: true;
    headers: ['X-Request-ID', 'X-Trace-ID'];
  };
}

// Winston logger configuration
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: process.env.LOG_FORMAT === 'pretty' 
    ? winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    : winston.format.combine(
        winston.format.timestamp({ format: 'ISO8601' }),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
  defaultMeta: {
    service: 'task-service',
    version: '1.0.0'
  },
  transports: [
    new winston.transports.Console()
  ]
});

// Usage with correlation IDs
function logWithContext(
  level: string,
  message: string,
  context: LogContext
): void {
  logger.log(level, message, {
    trace_id: context.traceId,
    span_id: context.spanId,
    user_id: context.userId,
    request_id: context.requestId,
    ...context.extra
  });
}
```

### 10.7 Monitoring Metrics

```typescript
// Prometheus metrics specification
interface MetricsConfig {
  // Endpoint
  endpoint: '/metrics';
  port: 3001;
  
  // Metric types
  metrics: {
    // Counter - only increases
    counters: [
      'http_requests_total',
      'events_published_total',
      'events_consumed_total',
      'errors_total'
    ];
    
    // Gauge - can go up/down
    gauges: [
      'active_connections',
      'cache_size',
      'queue_depth'
    ];
    
    // Histogram - distribution
    histograms: [
      'http_request_duration_seconds',
      'database_query_duration_seconds',
      'event_processing_duration_seconds'
    ];
    
    // Summary - percentiles
    summaries: [
      'http_response_size_bytes'
    ];
  };
}

// Metrics implementation
import { Counter, Gauge, Histogram } from 'prom-client';

const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'path', 'status_code']
});

const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'path'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10]
});

const activeConnections = new Gauge({
  name: 'active_connections',
  help: 'Number of active database connections'
});

// Middleware to collect metrics
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    
    httpRequestsTotal.inc({
      method: req.method,
      path: req.route?.path || 'unknown',
      status_code: res.statusCode
    });
    
    httpRequestDuration.observe({
      method: req.method,
      path: req.route?.path || 'unknown'
    }, duration);
  });
  
  next();
});
```

### 10.8 Alert Thresholds

```typescript
// Alerting configuration
interface AlertingConfig {
  // Alert rules
  rules: [
    {
      name: 'HighErrorRate';
      condition: 'rate(errors_total[5m]) / rate(http_requests_total[5m]) > 0.05';
      severity: 'critical';
      for: '5m';
      annotations: {
        summary: 'High error rate detected';
        description: 'Error rate is {{ $value }}% (threshold: 5%)';
      };
    },
    {
      name: 'HighLatency';
      condition: 'histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 1';
      severity: 'warning';
      for: '10m';
      annotations: {
        summary: 'High latency detected';
        description: 'P95 latency is {{ $value }}s (threshold: 1s)';
      };
    },
    {
      name: 'ServiceDown';
      condition: 'up{job="task-service"} == 0';
      severity: 'critical';
      for: '1m';
      annotations: {
        summary: 'Service is down';
        description: 'Task service has been down for more than 1 minute';
      };
    },
    {
      name: 'HighQueueDepth';
      condition: 'queue_depth > 1000';
      severity: 'warning';
      for: '5m';
      annotations: {
        summary: 'High queue depth';
        description: 'Queue depth is {{ $value }} (threshold: 1000)';
      };
    },
    {
      name: 'DatabaseConnectionPoolExhausted';
      condition: 'active_connections / max_connections > 0.9';
      severity: 'critical';
      for: '2m';
      annotations: {
        summary: 'Database connection pool nearly exhausted';
        description: 'Connection pool usage is {{ $value | humanizePercentage }}';
      };
    }
  ];
  
  // Notification channels
  channels: {
    slack: {
      webhook: '${SLACK_WEBHOOK_URL}';
      channel: '#alerts';
    };
    pagerduty: {
      serviceKey: '${PAGERDUTY_SERVICE_KEY}';
    };
    email: {
      recipients: ['oncall@company.com'];
    };
  };
  
  // Routing
  routing: {
    critical: ['pagerduty', 'slack'];
    warning: ['slack'];
    info: ['email'];
  };
}
```

---

## 11. Security Specification

### 11.1 Authentication Flow

```typescript
// JWT-based authentication
interface AuthConfig {
  // Token settings
  token: {
    algorithm: 'RS256';
    issuer: 'https://auth.phase5.io';
    audience: 'https://api.phase5.io';
    expiresIn: '1h';
    refreshExpiresIn: '7d';
  };
  
  // JWKS (JSON Web Key Set)
  jwks: {
    uri: 'https://auth.phase5.io/.well-known/jwks.json';
    cacheMaxAge: 600000;  // 10 minutes
  };
  
  // Validation
  validation: {
    requireExp: true;
    requireIat: true;
    requireSub: true;
    clockTolerance: 30;  // 30 seconds
  };
}

// Authentication middleware
async function authenticateRequest(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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
  
  try {
    // Verify token
    const decoded = await verifyToken(token);
    
    // Attach user to request
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      roles: decoded.roles || []
    };
    
    next();
  } catch (error) {
    res.status(401).json({
      error: {
        code: 'INVALID_TOKEN',
        message: error.message
      }
    });
  }
}
```

### 11.2 Token Validation

```typescript
// Token validation implementation
import { createRemoteJWKSet, jwtVerify } from 'jose';

const JWKS = createRemoteJWKSet(
  new URL('https://auth.phase5.io/.well-known/jwks.json'),
  {
    cacheMaxAge: 600000
  }
);

async function verifyToken(token: string): Promise<JWTClaims> {
  const { payload, protectedHeader } = await jwtVerify(token, JWKS, {
    issuer: 'https://auth.phase5.io',
    audience: 'https://api.phase5.io',
    algorithms: ['RS256'],
    clockTolerance: 30
  });
  
  // Additional validation
  if (!payload.sub) {
    throw new Error('Missing subject claim');
  }
  
  if (!payload.email) {
    throw new Error('Missing email claim');
  }
  
  return {
    id: payload.sub,
    email: payload.email as string,
    roles: (payload.roles as string[]) || [],
    permissions: (payload.permissions as string[]) || []
  };
}
```

### 11.3 Permission Enforcement

```typescript
// Role-Based Access Control (RBAC)
interface RBACConfig {
  // Roles
  roles: {
    admin: {
      description: 'Full system access';
      permissions: ['*'];
    };
    user: {
      description: 'Standard user access';
      permissions: [
        'tasks:read:own',
        'tasks:write:own',
        'tasks:delete:own',
        'reminders:read:own',
        'reminders:write:own'
      ];
    };
    viewer: {
      description: 'Read-only access';
      permissions: [
        'tasks:read:own',
        'reminders:read:own'
      ];
    };
  };
  
  // Permission patterns
  patterns: {
    resource: 'tasks' | 'reminders' | 'recurring';
    action: 'read' | 'write' | 'delete' | 'admin';
    scope: 'own' | 'all' | '*';
  };
}

// Permission middleware
function requirePermission(permission: string) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const user = req.user;
    
    if (!user) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED' } });
      return;
    }
    
    // Check if user has permission
    const hasPermission = await checkPermission(user.id, permission);
    
    if (!hasPermission) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `Missing required permission: ${permission}`
        }
      });
      return;
    }
    
    next();
  };
}

// Usage
app.get(
  '/tasks',
  authenticateRequest,
  requirePermission('tasks:read:own'),
  listTasks
);
```

### 11.4 Secrets Access Policies

```yaml
# Kubernetes Secrets with RBAC
apiVersion: v1
kind: Secret
metadata:
  name: task-service-secrets
  namespace: phase5
  annotations:
    # Sealed Secrets annotation
    sealedsecrets.bitnami.com/cluster-wide: "true"
type: Opaque
data:
  DATABASE_URL: <base64-encoded>
  JWT_SECRET: <base64-encoded>
  API_KEY: <base64-encoded>
---
# ServiceAccount for task-service
apiVersion: v1
kind: ServiceAccount
metadata:
  name: task-service-sa
  namespace: phase5
---
# Role to access secrets
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: task-service-secrets-reader
  namespace: phase5
rules:
- apiGroups: [""]
  resources: ["secrets"]
  resourceNames: ["task-service-secrets"]
  verbs: ["get"]
---
# RoleBinding
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: task-service-secrets-binding
  namespace: phase5
subjects:
- kind: ServiceAccount
  name: task-service-sa
  namespace: phase5
roleRef:
  kind: Role
  name: task-service-secrets-reader
  apiGroup: rbac.authorization.k8s.io
```

### 11.5 Security Headers

```typescript
// Security middleware
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:']
    }
  },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: { policy: "same-site" },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: { permittedPolicies: 'none' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xssFilter: true
}));
```

---

## 12. CI/CD Specification

### 12.1 GitHub Actions Workflow

```yaml
# .github/workflows/ci-cd.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
    tags: ['v*']
  pull_request:
    branches: [main, develop]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  # ============================================
  # BUILD AND TEST
  # ============================================
  build-and-test:
    name: Build and Test
    runs-on: ubuntu-latest
    
    strategy:
      matrix:
        service: [task-service, reminder-service, recurring-service]
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v4
    
    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20'
        cache: 'npm'
        cache-dependency-path: services/${{ matrix.service }}/package-lock.json
    
    - name: Install dependencies
      working-directory: services/${{ matrix.service }}
      run: npm ci
    
    - name: Run linter
      working-directory: services/${{ matrix.service }}
      run: npm run lint
    
    - name: Run type check
      working-directory: services/${{ matrix.service }}
      run: npm run type-check
    
    - name: Run unit tests
      working-directory: services/${{ matrix.service }}
      run: npm run test:unit
      env:
        CI: true
    
    - name: Build
      working-directory: services/${{ matrix.service }}
      run: npm run build
    
    - name: Upload build artifacts
      uses: actions/upload-artifact@v4
      with:
        name: ${{ matrix.service }}-build
        path: services/${{ matrix.service }}/dist
        retention-days: 1

  # ============================================
  # INTEGRATION TESTS
  # ============================================
  integration-tests:
    name: Integration Tests
    runs-on: ubuntu-latest
    needs: build-and-test
    
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_DB: test_phase5
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v4
    
    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run integration tests
      run: npm run test:integration
      env:
        DATABASE_URL: postgresql://test:test@localhost:5432/test_phase5
        REDIS_URL: redis://localhost:6379
        CI: true
    
    - name: Upload test results
      uses: actions/upload-artifact@v4
      if: always()
      with:
        name: test-results
        path: test-results/
        retention-days: 7

  # ============================================
  # SECURITY SCAN
  # ============================================
  security-scan:
    name: Security Scan
    runs-on: ubuntu-latest
    needs: build-and-test
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v4
    
    - name: Run npm audit
      run: npm audit --audit-level=high
    
    - name: Run Snyk
      uses: snyk/actions/node@master
      env:
        SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
    
    - name: Run Trivy vulnerability scanner
      uses: aquasecurity/trivy-action@master
      with:
        scan-type: 'fs'
        scan-ref: '.'
        format: 'sarif'
        output: 'trivy-results.sarif'
    
    - name: Upload Trivy results to GitHub Security
      uses: github/codeql-action/upload-sarif@v3
      with:
        sarif_file: 'trivy-results.sarif'

  # ============================================
  # BUILD AND PUSH IMAGE
  # ============================================
  build-and-push:
    name: Build and Push Image
    runs-on: ubuntu-latest
    needs: [build-and-test, integration-tests, security-scan]
    if: github.event_name == 'push'
    
    permissions:
      contents: read
      packages: write
    
    strategy:
      matrix:
        service: [task-service, reminder-service, recurring-service]
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v4
    
    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v3
    
    - name: Log in to Container Registry
      uses: docker/login-action@v3
      with:
        registry: ${{ env.REGISTRY }}
        username: ${{ github.actor }}
        password: ${{ secrets.GITHUB_TOKEN }}
    
    - name: Extract metadata
      id: meta
      uses: docker/metadata-action@v5
      with:
        images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/${{ matrix.service }}
        tags: |
          type=ref,event=branch
          type=ref,event=pr
          type=semver,pattern={{version}}
          type=sha,prefix=
    
    - name: Build and push
      uses: docker/build-push-action@v5
      with:
        context: services/${{ matrix.service }}
        push: true
        tags: ${{ steps.meta.outputs.tags }}
        labels: ${{ steps.meta.outputs.labels }}
        cache-from: type=gha
        cache-to: type=gha,mode=max
        platforms: linux/amd64,linux/arm64

  # ============================================
  # DEPLOY TO STAGING
  # ============================================
  deploy-staging:
    name: Deploy to Staging
    runs-on: ubuntu-latest
    needs: build-and-push
    if: github.ref == 'refs/heads/develop'
    environment: staging
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v4
    
    - name: Setup kubectl
      uses: azure/setup-kubectl@v3
      with:
        version: 'v1.29.0'
    
    - name: Configure kubeconfig
      run: |
        mkdir -p ~/.kube
        echo "${{ secrets.STAGING_KUBECONFIG }}" | base64 -d > ~/.kube/config
    
    - name: Deploy to staging
      run: |
        kubectl apply -f k8s/staging/ --recursive
        kubectl rollout restart deployment -n phase5-staging
    
    - name: Wait for rollout
      run: |
        kubectl rollout status deployment/task-service -n phase5-staging --timeout=300s
        kubectl rollout status deployment/reminder-service -n phase5-staging --timeout=300s
        kubectl rollout status deployment/recurring-service -n phase5-staging --timeout=300s
    
    - name: Run smoke tests
      run: |
        npm run test:smoke -- --environment=staging

  # ============================================
  # DEPLOY TO PRODUCTION
  # ============================================
  deploy-production:
    name: Deploy to Production
    runs-on: ubuntu-latest
    needs: deploy-staging
    if: github.ref == 'refs/heads/main'
    environment: production
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v4
    
    - name: Setup kubectl
      uses: azure/setup-kubectl@v3
      with:
        version: 'v1.29.0'
    
    - name: Configure kubeconfig
      run: |
        mkdir -p ~/.kube
        echo "${{ secrets.PRODUCTION_KUBECONFIG }}" | base64 -d > ~/.kube/config
    
    - name: Deploy to production
      run: |
        kubectl apply -f k8s/production/ --recursive
        kubectl rollout restart deployment -n phase5-production
    
    - name: Wait for rollout
      run: |
        kubectl rollout status deployment/task-service -n phase5-production --timeout=600s
        kubectl rollout status deployment/reminder-service -n phase5-production --timeout=600s
        kubectl rollout status deployment/recurring-service -n phase5-production --timeout=600s
    
    - name: Run health checks
      run: |
        curl -f https://api.phase5.io/healthz || exit 1
    
    - name: Create GitHub Release
      if: startsWith(github.ref, 'refs/tags/v')
      uses: softprops/action-gh-release@v1
      with:
        generate_release_notes: true

  # ============================================
  # ROLLBACK (Manual Trigger)
  # ============================================
  rollback:
    name: Rollback Deployment
    runs-on: ubuntu-latest
    if: github.event_name == 'workflow_dispatch'
    
    inputs:
      environment:
        description: 'Environment to rollback'
        required: true
        type: choice
        options:
          - staging
          - production
      service:
        description: 'Service to rollback'
        required: true
        type: choice
        options:
          - task-service
          - reminder-service
          - recurring-service
          - all
    
    steps:
    - name: Configure kubeconfig
      run: |
        mkdir -p ~/.kube
        echo "${{ secrets[format('{0}_KUBECONFIG', inputs.environment | upper)] }}" | base64 -d > ~/.kube/config
    
    - name: Rollback
      run: |
        if [ "${{ inputs.service }}" == "all" ]; then
          kubectl rollout undo deployment -n phase5-${{ inputs.environment }}
        else
          kubectl rollout undo deployment/${{ inputs.service }} -n phase5-${{ inputs.environment }}
        fi
    
    - name: Wait for rollout
      run: |
        kubectl rollout status deployment -n phase5-${{ inputs.environment }} --timeout=600s
```

### 12.2 Testing Stages

```typescript
// Test configuration
interface TestConfig {
  // Unit tests
  unit: {
    pattern: '*.test.ts';
    coverage: {
      threshold: 80;
      directories: ['src/'];
    };
  };
  
  // Integration tests
  integration: {
    pattern: '*.integration.test.ts';
    timeout: 30000;
    retries: 2;
  };
  
  // End-to-end tests
  e2e: {
    pattern: '*.e2e.test.ts';
    timeout: 60000;
    browsers: ['chromium', 'firefox'];
  };
  
  // Smoke tests
  smoke: {
    pattern: '*.smoke.test.ts';
    timeout: 10000;
    endpoints: [
      '/healthz',
      '/readyz',
      '/api/v1/tasks'
    ];
  };
}
```

### 12.3 Artifact Generation

```yaml
# Build artifacts specification
artifacts:
  # Container images
  images:
    registry: ghcr.io
    repository: phase5
    tags:
      - latest
      - ${VERSION}
      - ${SHA}
    platforms:
      - linux/amd64
      - linux/arm64
  
  # Helm charts
  charts:
    repository: ghcr.io/phase5/charts
    version: ${VERSION}
    appVersion: ${VERSION}
  
  # Documentation
  docs:
    output: docs/
    format: markdown
    include:
      - API.md
      - DEPLOYMENT.md
      - ARCHITECTURE.md
  
  # SBOM (Software Bill of Materials)
  sbom:
    format: spdx
    output: sbom.spdx.json
```

---

## 13. Operational Runbook

### 13.1 Deployment Procedures

```markdown
# Deployment Checklist

## Pre-Deployment

- [ ] All tests passing (unit, integration, e2e)
- [ ] Security scan completed with no critical issues
- [ ] Code review approved
- [ ] CHANGELOG.md updated
- [ ] Version bumped according to semver
- [ ] Database migrations reviewed and tested
- [ ] Rollback plan documented

## Deployment

- [ ] Notify team on Slack
- [ ] Create deployment tag
- [ ] Trigger CI/CD pipeline
- [ ] Monitor pipeline progress
- [ ] Verify image pushed to registry

## Post-Deployment

- [ ] Verify pods are running: `kubectl get pods -n phase5`
- [ ] Check rollout status: `kubectl rollout status deployment -n phase5`
- [ ] Run health checks: `curl https://api.phase5.io/healthz`
- [ ] Monitor error rates in Grafana
- [ ] Check logs for errors: `kubectl logs -l app=task-service -n phase5`
- [ ] Verify metrics are being collected
- [ ] Run smoke tests
- [ ] Update status page

## Rollback (if needed)

- [ ] Trigger rollback: `kubectl rollout undo deployment/task-service -n phase5`
- [ ] Wait for rollback: `kubectl rollout status deployment/task-service -n phase5`
- [ ] Verify service is healthy
- [ ] Investigate root cause
- [ ] Document incident
```

### 13.2 Incident Response

```markdown
# Incident Response Procedures

## Severity Levels

### P0 - Critical
- **Definition**: Complete service outage, data loss
- **Response Time**: Immediate (< 15 minutes)
- **Actions**:
  1. Page on-call engineer
  2. Create incident channel
  3. Assess impact
  4. Implement mitigation
  5. Communicate to stakeholders

### P1 - High
- **Definition**: Major feature broken, high error rate
- **Response Time**: < 1 hour
- **Actions**:
  1. Notify on-call engineer
  2. Investigate root cause
  3. Deploy fix or rollback
  4. Post-mortem

### P2 - Medium
- **Definition**: Minor feature broken, degraded performance
- **Response Time**: < 4 hours
- **Actions**:
  1. Create ticket
  2. Assign to engineer
  3. Fix in next release

### P3 - Low
- **Definition**: Cosmetic issue, minor bug
- **Response Time**: Next sprint
- **Actions**:
  1. Create ticket
  2. Prioritize in backlog
```

### 13.3 Monitoring Dashboard

```json
{
  "dashboard": {
    "title": "Phase V Platform Overview",
    "panels": [
      {
        "title": "Request Rate",
        "type": "graph",
        "query": "rate(http_requests_total[5m])"
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "query": "rate(http_requests_total{status_code=~\"5..\"}[5m])"
      },
      {
        "title": "Latency (P50, P95, P99)",
        "type": "graph",
        "query": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))"
      },
      {
        "title": "Pod CPU Usage",
        "type": "graph",
        "query": "rate(container_cpu_usage_seconds_total{namespace=\"phase5\"}[5m])"
      },
      {
        "title": "Pod Memory Usage",
        "type": "graph",
        "query": "container_memory_usage_bytes{namespace=\"phase5\"}"
      },
      {
        "title": "Database Connections",
        "type": "graph",
        "query": "active_connections"
      },
      {
        "title": "Event Queue Depth",
        "type": "graph",
        "query": "queue_depth"
      },
      {
        "title": "Service Status",
        "type": "stat",
        "query": "up{namespace=\"phase5\"}"
      }
    ]
  }
}
```

---

## 14. Appendices

### Appendix A: Glossary

| Term | Definition |
|------|------------|
| **Dapr** | Distributed Application Runtime - provides building blocks for cloud-native apps |
| **CloudEvents** | Specification for describing event data in a common way |
| **HPA** | Horizontal Pod Autoscaler - Kubernetes resource for automatic scaling |
| **JWKS** | JSON Web Key Set - cryptographic keys for JWT verification |
| **DLQ** | Dead Letter Queue - queue for failed messages |
| **RBAC** | Role-Based Access Control - authorization mechanism |
| **SBOM** | Software Bill of Materials - list of components in software |

### Appendix B: References

- [Dapr Documentation](https://docs.dapr.io/)
- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [CloudEvents Specification](https://cloudevents.io/)
- [OpenAPI Specification](https://swagger.io/specification/)
- [Prometheus Metrics](https://prometheus.io/docs/practices/naming/)

### Appendix C: Revision History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0.0 | 2026-02-19 | System Architect | Initial specification |
| 2.0.0 | 2026-02-20 | System Architect | Part B: Local Deployment Specification |
| 3.0.0 | 2026-02-20 | System Architect | Part C: Cloud Deployment Specification |

---

## 15. Part C: Cloud Deployment Detailed Specifications

### 15.1 Deployment Agent Specifications

#### 15.1.1 Cloud Provider Selection

**Primary Provider: DigitalOcean Kubernetes (DOKS)**
```yaml
provider: digitalocean
reason: Cost-effective for startups, simple setup, good documentation
cluster:
  name: phase5-production
  region: nyc1  # New York - closest to majority of users
  version: 1.28.2-do.0
  nodes:
    count: 3
    size: s-2vcpu-4gb  # 2 vCPU, 4GB RAM per node
    autoScale:
      enabled: true
      minNodes: 3
      maxNodes: 10
  features:
    ha: true
    autoUpgrade: true
    monitoring: true
```

**Alternative: Google Kubernetes Engine (GKE)**
```yaml
provider: google-cloud
cluster:
  name: phase5-production
  region: us-central1-a
  version: 1.28
  nodes:
    count: 3
    machineType: e2-standard-2
  features:
    autopilot: false
    releaseChannel: regular
```

**Alternative: Azure Kubernetes Service (AKS)**
```yaml
provider: azure
cluster:
  name: phase5-production
  resourceGroup: phase5-rg
  location: eastus
  nodes:
    count: 3
    vmSize: Standard_B2s
  features:
    managedIdentity: true
    azurePolicy: true
```

---

#### 15.1.2 Kubernetes Cluster Setup - Step by Step

**Step 1: Install Cloud CLI**
```bash
# DigitalOcean
curl -sL https://github.com/digitalocean/doctl/releases/download/v1.103.0/doctl-1.103.0-linux-amd64.tar.gz | tar -xz
sudo mv doctl /usr/local/bin

# Authenticate
doctl auth init

# Google Cloud
curl https://sdk.cloud.google.com | bash
gcloud auth login

# Azure
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash
az login
```

**Step 2: Create Kubernetes Cluster**
```bash
# DigitalOcean
doctl kubernetes cluster create phase5-production \
  --region nyc1 \
  --version 1.28.2-do.0 \
  --count 3 \
  --size s-2vcpu-4gb \
  --auto-upgrade \
  --monitoring

# Save kubeconfig
doctl kubernetes cluster kubeconfig save phase5-production

# Verify cluster
kubectl get nodes
```

**Step 3: Configure kubectl Context**
```bash
# Set context
kubectl config use-context do-nyc1-phase5-production

# Create namespace
kubectl create namespace phase5-production
kubectl label namespace phase5-production env=production
```

**Step 4: Install Helm**
```bash
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
helm version
```

---

#### 15.1.3 Dapr Components Deployment

**Step 1: Install Dapr on Kubernetes**
```bash
# Add Dapr Helm repo
helm repo add dapr https://dapr.github.io/helm-charts/
helm repo update

# Install Dapr with HA enabled
helm upgrade --install dapr dapr/dapr \
  --version 1.12.0 \
  --namespace dapr-system \
  --create-namespace \
  --set global.ha.enabled=true \
  --set global.mtls.enabled=true \
  --set global.log.level=info \
  --wait

# Verify Dapr installation
kubectl get pods -n dapr-system
dapr status -k
```

**Step 2: Deploy Dapr Components**

**Pub/Sub Component (Kafka):**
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
```

**State Store Component (PostgreSQL):**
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
```

**Cron Binding Component:**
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
    value: "@every 1m"  # Execute every minute
  - name: direction
    value: "input"
```

**Secrets Component (Kubernetes Secrets):**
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
  initMetadata: []
```

**Service Invocation Configuration:**
```yaml
# infrastructure/dapr/configurations/configuration.yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: dapr-config
  namespace: phase5-production
  annotations:
    version: 1.0.0
spec:
  httpPipeline:
    handlers:
    - type: middleware.http.opentelemetry
  tracing:
    samplingRate: "1"
    zipkin:
      endpointAddress: "http://zipkin.observability.svc.cluster.local:9411/api/v2/spans"
  secrets:
    scopes:
    - storeName: kubernetes-secrets
      defaultAccess: allow
      secrets:
        - key: postgres-secret
        - key: redis-secret
  accessControl:
    defaultAction: deny
    trustDomain: public
    policy:
    - appId: backend
      defaultAction: allow
      trustDomain: public
      namespace: phase5-production
      operations:
      - operation: POST
        path: "/api/v1/tasks/*"
      - operation: GET
        path: "/api/v1/tasks/*"
```

**Deploy All Components:**
```bash
# Apply all Dapr components
kubectl apply -f infrastructure/dapr/components/

# Verify components
kubectl get components -n phase5-production
kubectl get configurations -n phase5-production
```

---

#### 15.1.4 Deployment Scripts Structure

**Main Deployment Script:**
```bash
#!/bin/bash
# scripts/deploy-production.sh

set -e

# Configuration
NAMESPACE="phase5-production"
CLUSTER_NAME="phase5-production"
REGION="nyc1"

echo "=== Phase 5 Production Deployment ==="

# Step 1: Create cluster (if not exists)
echo "[1/7] Creating Kubernetes cluster..."
doctl kubernetes cluster get $CLUSTER_NAME || \
  doctl kubernetes cluster create $CLUSTER_NAME \
    --region $REGION \
    --version 1.28.2-do.0 \
    --count 3 \
    --size s-2vcpu-4gb

# Step 2: Configure kubectl
echo "[2/7] Configuring kubectl..."
doctl kubernetes cluster kubeconfig save $CLUSTER_NAME

# Step 3: Create namespace
echo "[3/7] Creating namespace..."
kubectl create namespace $NAMESPACE --dry-run=client -o yaml | kubectl apply -f -

# Step 4: Install Dapr
echo "[4/7] Installing Dapr..."
helm upgrade --install dapr dapr/dapr \
  --version 1.12.0 \
  --namespace dapr-system \
  --create-namespace \
  --set global.ha.enabled=true \
  --wait

# Step 5: Deploy Kafka
echo "[5/7] Deploying Kafka..."
helm repo add bitnami https://charts.bitnami.com/bitnami
helm upgrade --install phase5-kafka bitnami/kafka \
  --namespace $NAMESPACE \
  --set replicaCount=3 \
  --set persistence.size=10Gi \
  --wait

# Step 6: Deploy secrets
echo "[6/7] Deploying secrets..."
kubectl apply -f infrastructure/dapr/secrets.yaml -n $NAMESPACE

# Step 7: Deploy components and services
echo "[7/7] Deploying components and services..."
kubectl apply -f infrastructure/dapr/components/ -n $NAMESPACE
kubectl apply -f k8s/production/ -n $NAMESPACE

echo "=== Deployment Complete ==="
kubectl get pods -n $NAMESPACE
```

---

### 15.2 Messaging Agent Specifications

#### 15.2.1 Kafka on Redpanda Cloud Setup

**Option 1: Self-Hosted Kafka (Kubernetes)**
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
  entityOperator:
    topicOperator: {}
    userOperator: {}
```

**Option 2: Redpanda Cloud (Managed)**
```yaml
# Configuration for Redpanda Cloud
redpanda:
  cloudProvider: aws
  region: us-east-1
  clusterName: phase5-production
  connectionType: public
  authentication:
    type: sasl
    username: phase5-user
    passwordSecretRef:
      name: redpanda-secret
      key: password
  networking:
    accessType: public
  throughput:
    tier: tier-1-50mbps
```

---

#### 15.2.2 Topics Specification

**Topic Configuration:**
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

---

#### 15.2.3 Message Formats Specification

**Task Event Message:**
```json
{
  "specversion": "1.0",
  "type": "task.created",
  "source": "backend-service",
  "id": "uuid-here",
  "time": "2026-02-20T10:30:00Z",
  "datacontenttype": "application/json",
  "subject": "task:123",
  "data": {
    "task_id": "uuid-here",
    "user_id": "user-uuid",
    "title": "Task Title",
    "status": "pending",
    "priority": "high",
    "action": "created"
  }
}
```

**Reminder Event Message:**
```json
{
  "specversion": "1.0",
  "type": "reminder.triggered",
  "source": "reminder-service",
  "id": "uuid-here",
  "time": "2026-02-20T10:30:00Z",
  "datacontenttype": "application/json",
  "data": {
    "reminder_id": "uuid-here",
    "task_id": "task-uuid",
    "user_id": "user-uuid",
    "message": "Task due in 1 hour",
    "scheduled_at": "2026-02-20T10:30:00Z"
  }
}
```

---

#### 15.2.4 Dapr Pub/Sub Integration

**Subscription Configuration:**
```yaml
# infrastructure/dapr/subscriptions/task-events-sub.yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: task-events-subscription
  namespace: phase5-production
spec:
  pubsubname: kafka-pubsub
  topic: task-events
  route: /api/v1/events/tasks
  routes:
    rules:
    - match: 'type == "task.created"'
      path: "/api/v1/events/tasks/created"
    - match: 'type == "task.completed"'
      path: "/api/v1/events/tasks/completed"
  scopes:
    - notification-service
    - recurring-service
---
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: reminder-events-subscription
  namespace: phase5-production
spec:
  pubsubname: kafka-pubsub
  topic: reminder-events
  route: /api/v1/events/reminders
  scopes:
    - notification-service
    - websocket-service
```

---

### 15.3 CI/CD Agent Specifications

#### 15.3.1 GitHub Actions Workflow

**Complete CI/CD Pipeline:**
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
  KUBERNETES_VERSION: 1.28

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
          platforms: linux/amd64,linux/arm64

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

#### 15.3.2 Branch Policies

```yaml
# .github/branch-protection.yml
branches:
  - name: main
    protection:
      required_pull_request_reviews:
        required_approving_review_count: 2
        dismiss_stale_reviews: true
        require_code_owner_reviews: true
      required_status_checks:
        strict: true
        contexts:
          - build-and-test
          - security-audit
      enforce_admins: true
      required_linear_history: true
      allow_force_pushes: false
      allow_deletions: false
  
  - name: develop
    protection:
      required_pull_request_reviews:
        required_approving_review_count: 1
      required_status_checks:
        strict: true
        contexts:
          - build-and-test
```

---

#### 15.3.3 Secrets Handling

```yaml
# Required GitHub Secrets
secrets:
  # Kubernetes Access
  KUBE_CONFIG_STAGING: "<base64-encoded-staging-kubeconfig>"
  KUBE_CONFIG_PRODUCTION: "<base64-encoded-production-kubeconfig>"
  
  # Container Registry
  DOCKER_REGISTRY_TOKEN: "<github-token>"
  
  # Notifications
  SLACK_WEBHOOK_URL: "https://hooks.slack.com/services/..."
  
  # Database
  DB_PASSWORD: "<secure-password>"
  REDIS_PASSWORD: "<secure-password>"
  
  # API Keys
  JWT_SECRET: "<secure-jwt-secret>"
  API_KEY: "<secure-api-key>"
```

---

### 15.4 Monitoring Agent Specifications

#### 15.4.1 Metrics Collection

**Prometheus Configuration:**
```yaml
# monitoring/prometheus/prometheus-config.yaml
apiVersion: monitoring.coreos.com/v1
kind: Prometheus
metadata:
  name: phase5-prometheus
  namespace: observability
spec:
  version: v2.47.0
  replicas: 2
  retention: 15d
  resources:
    requests:
      memory: 400Mi
      cpu: 200m
    limits:
      memory: 2Gi
      cpu: 1000m
  serviceMonitorSelector:
    matchLabels:
      app: phase5
  serviceMonitorNamespaceSelector:
    matchLabels:
      monitoring: enabled
  alerting:
    alertmanagers:
    - namespace: observability
      name: alertmanager
      port: web
  scrapeInterval: 15s
  evaluationInterval: 15s
```

**ServiceMonitor Configuration:**
```yaml
# monitoring/prometheus/servicemonitor.yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: phase5-services
  namespace: phase5-production
  labels:
    app: phase5
spec:
  selector:
    matchLabels:
      app: phase5-service
  namespaceSelector:
    matchNames:
      - phase5-production
  endpoints:
  - port: metrics
    interval: 15s
    path: /metrics
    scheme: http
```

---

#### 15.4.2 Grafana Dashboards

**Main Dashboard:**
```yaml
# monitoring/grafana/dashboards/phase5-overview.json
{
  "dashboard": {
    "title": "Phase V Platform Overview",
    "panels": [
      {
        "id": 1,
        "title": "Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total{namespace=\"phase5-production\"}[5m])",
            "legendFormat": "{{service}}"
          }
        ]
      },
      {
        "id": 2,
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total{namespace=\"phase5-production\",status_code=~\"5..\"}[5m])",
            "legendFormat": "{{service}}"
          }
        ]
      },
      {
        "id": 3,
        "title": "Latency (P95)",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{namespace=\"phase5-production\"}[5m]))",
            "legendFormat": "{{service}}"
          }
        ]
      },
      {
        "id": 4,
        "title": "Pod CPU Usage",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(container_cpu_usage_seconds_total{namespace=\"phase5-production\"}[5m])",
            "legendFormat": "{{pod}}"
          }
        ]
      },
      {
        "id": 5,
        "title": "Dapr Sidecar Health",
        "type": "stat",
        "targets": [
          {
            "expr": "up{namespace=\"phase5-production\",dapr_io_sidecar=\"true\"}",
            "legendFormat": "{{app_id}}"
          }
        ]
      }
    ]
  }
}
```

---

#### 15.4.3 Alert Configuration

```yaml
# monitoring/alertmanager/alerts.yaml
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

---

### 15.5 Permissions & Security

#### 15.5.1 Access Roles

```yaml
# infrastructure/rbac/roles.yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: deployment-agent-role
  namespace: phase5-production
rules:
- apiGroups: ["", "apps", "dapr.io"]
  resources: ["deployments", "services", "pods", "components"]
  verbs: ["get", "list", "create", "update", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: monitoring-agent-role
  namespace: phase5-production
rules:
- apiGroups: ["", "metrics.k8s.io"]
  resources: ["pods", "services", "nodes"]
  verbs: ["get", "list", "watch"]
- nonResourceURLs: ["/metrics", "/healthz"]
  verbs: ["get"]
---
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
```

---

#### 15.5.2 Authentication Flow

```yaml
# Service-to-Service Authentication
authentication:
  method: mTLS
  provider: dapr-sentry
  certificate:
    validity: 24h
    autoRenew: true
  
  # JWT for User Authentication
  jwt:
    issuer: "https://auth.phase5.io"
    audience: "phase5-api"
    algorithm: RS256
    jwksUri: "https://auth.phase5.io/.well-known/jwks.json"
```

---

### 15.6 Interactions & Data Flow

#### 15.6.1 Agent Communication Sequence

```
1. Developer pushes code to GitHub
   ↓
2. CI/CD Agent detects push
   ↓
3. CI/CD Agent triggers build pipeline
   ↓
4. Build Docker images and push to registry
   ↓
5. Deployment Agent detects new images
   ↓
6. Deployment Agent updates Kubernetes deployments
   ↓
7. Dapr Sidecars inject into pods
   ↓
8. Messaging Agent configures Kafka topics
   ↓
9. Services start and register with Dapr
   ↓
10. Monitoring Agent starts collecting metrics
    ↓
11. Alerts configured in Alertmanager
```

---

#### 15.6.2 Data Flow Example

**Task Creation Flow:**
```
1. User creates task via API
   POST /api/v1/tasks
   Body: {"title": "My Task", "priority": "high"}

2. Backend Service receives request
   - Validates input
   - Saves to PostgreSQL via Dapr State Store
   - Publishes event via Dapr Pub/Sub

3. Event published to Kafka
   Topic: task.events
   Message: {"type": "task.created", "data": {...}}

4. Notification Service receives event
   - Subscribed via Dapr Subscription
   - Creates reminder if needed
   - Sends notification

5. WebSocket Service receives event
   - Broadcasts to connected clients
   - Real-time update

6. Monitoring Agent logs metrics
   - Request count incremented
   - Latency recorded
   - Error rate updated
```

---

**Part C specifications are complete and implementation-ready. All agents, services, and components have detailed configurations that can be directly deployed via CI/CD pipeline.**

*Part C Specifications Added: February 20, 2026*

---

## 15. Part B: Local Deployment Specification (Minikube + Full Dapr Integration)

### 15.1 Deployment Environment Overview

This section defines the complete functional and technical specification for a **local distributed deployment environment** that runs the full application stack inside a Kubernetes-based local cluster using Minikube and full Dapr sidecar integration.

#### 15.1.1 Purpose

The local deployment environment serves as a **production simulation platform** enabling:
- Full distributed system behavior validation
- Event-driven workflow testing
- Runtime integration verification
- Service independence confirmation
- Developer environment reproducibility
- Pre-production validation

#### 15.1.2 Design Principles

1. **Containerized Workloads**: All services run as containerized pods
2. **Service Isolation**: Each service operates independently
3. **Internal Networking**: Communication via cluster networking, not hardcoded URLs
4. **Deterministic Setup**: Scripted startup, restart, teardown, redeployment
5. **Runtime Abstraction**: Dapr sidecars provide infrastructure building blocks
6. **Observability**: Full visibility into logs, metrics, and events
7. **Portability**: Configuration reusable for production deployment

---

### 15.2 Cluster Architecture

#### 15.2.1 Kubernetes Cluster Specification

```yaml
# Minikube Configuration
apiVersion: minikube.sigs.k8s.io/v1
kind: Cluster
metadata:
  name: phase5-local
spec:
  driver: docker
  cpus: 4
  memory: 8192
  diskSize: 40gb
  kubernetesVersion: v1.28.0
  containerRuntime: docker
  addons:
    - ingress
    - metrics-server
    - dashboard
```

**Requirements:**
- Minikube version: ≥ 1.32.0
- Kubernetes version: ≥ 1.28.0
- Docker driver for container runtime
- 4 CPU cores minimum
- 8GB RAM minimum
- 40GB disk space

#### 15.2.2 Namespace Configuration

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: phase5
  labels:
    name: phase5
    environment: local
    dapr.io/enabled: "true"
```

**Namespace Isolation:**
- All Phase V resources deployed in `phase5` namespace
- Network policies restrict cross-namespace communication
- Resource quotas prevent resource exhaustion

#### 15.2.3 Resource Quotas

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: phase5-quota
  namespace: phase5
spec:
  hard:
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
    pods: "20"
    services: "10"
    secrets: "10"
    configmaps: "10"
```

---

### 15.3 Distributed Application Runtime (Dapr)

#### 15.3.1 Sidecar Deployment Model

Every application pod MUST have a Dapr sidecar attached:

```yaml
# Pod Annotation Example
metadata:
  annotations:
    dapr.io/enabled: "true"
    dapr.io/app-id: "backend"
    dapr.io/app-port: "3001"
    dapr.io/enabled-metrics: "true"
    dapr.io/metrics-port: "9090"
    dapr.io/log-level: "info"
    dapr.io/sentry-address: "sentry.dapr-system.svc.cluster.local:80"
```

**Sidecar Configuration:**
- Automatic injection via Dapr operator
- mTLS enabled for secure communication
- Metrics collection on port 9090
- Logging at INFO level

#### 15.3.2 Pub/Sub Building Block

**Component Specification:**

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
    value: "redis-master.phase5.svc.cluster.local:6379"
  - name: redisPassword
    secretKeyRef:
      name: redis-secret
      key: password
      optional: "true"
  - name: redisType
    value: "redis"
  - name: concurrency
    value: "10"
  - name: redactMetadata
    value: "true"
```

**Behavioral Requirements:**
- At-least-once delivery guarantee
- Message redelivery on failure (max 3 retries)
- Dead letter queue for failed messages
- Concurrent message processing (10 concurrent)
- Metadata redaction in logs

**Topics:**

| Topic | Publishers | Subscribers | Purpose |
|-------|------------|-------------|---------|
| `task.events` | backend | notification-service, recurring-service | Task state changes |
| `notifications` | backend, recurring-service | notification-service | Notification triggers |
| `reminders` | reminder-service | notification-service, websocket-service | Reminder events |
| `broadcast` | all-services | websocket-service | Real-time broadcasts |

#### 15.3.3 State Store Building Block

**Component Specification:**

```yaml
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

**Behavioral Requirements:**
- ACID compliance for state operations
- Connection pooling (20 max, 5 idle)
- Connection lifetime: 5 minutes
- State versioning for optimistic concurrency
- Encryption at rest for sensitive data

**State Access Pattern:**

```typescript
// Save state
await daprClient.state.save('statestore', [
  {
    key: 'task:uuid-here',
    value: { id: 'uuid', title: 'Task', status: 'pending' },
    etag: '1',
    options: {
      concurrency: 'first-write-wins',
      consistency: 'strong'
    }
  }
]);

// Get state
const task = await daprClient.state.get('statestore', 'task:uuid-here');

// Delete state
await daprClient.state.delete('statestore', 'task:uuid-here');
```

#### 15.3.4 Cron Binding Building Block

**Component Specification:**

```yaml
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

**Behavioral Requirements:**
- Triggers every 60 seconds
- Sends POST request to subscribed service
- Payload includes trigger timestamp
- Retry on failure (exponential backoff)

**Subscription:**

```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: cron-subscription
  namespace: phase5
spec:
  pubsubname: cron-trigger
  topic: cron-topic
  route: /cron/trigger
  scopes:
    - recurring-service
```

#### 15.3.5 Secret Store Building Block

**Component Specification:**

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kubernetes-secrets
  namespace: phase5
spec:
  type: secretstores.kubernetes
  version: v1
  initMetadata:
    []
```

**Usage Pattern:**

```yaml
# Referencing secrets in components
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: statestore
spec:
  metadata:
  - name: connectionString
    secretKeyRef:
      name: postgres-secret
      key: connectionString
```

**Secrets Management:**
- Kubernetes native secrets
- No secrets in source code
- Runtime secret retrieval via Dapr API
- Secret rotation support

#### 15.3.6 Service Invocation Building Block

**Behavioral Specification:**

```typescript
// Service-to-service call via Dapr
const result = await daprClient.invoker.invokeMethod({
  appId: 'notification-service',
  methodName: 'sendNotification',
  method: 'POST',
  data: { type: 'email', recipient: 'user@example.com' }
});
```

**Features:**
- Automatic service discovery
- mTLS encryption
- Automatic retries (3 attempts)
- Circuit breaker pattern
- Timeout configuration (default: 30s)

---

### 15.4 Application Services Specification

#### 15.4.1 Backend Service (Core API)

**Deployment Configuration:**

```yaml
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
          protocol: TCP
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
        - name: DAPR_HTTP_HOST
          value: "localhost"
        - name: DAPR_HTTP_PORT
          value: "3500"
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
          timeoutSeconds: 5
          failureThreshold: 3
        readinessProbe:
          httpGet:
            path: /readyz
            port: 3001
          initialDelaySeconds: 5
          periodSeconds: 5
          timeoutSeconds: 3
          failureThreshold: 3
```

**Service Specification:**

| Attribute | Value |
|-----------|-------|
| **Port** | 3001 |
| **Replicas** | 3 |
| **Memory Request** | 128Mi |
| **CPU Request** | 100m |
| **Memory Limit** | 256Mi |
| **CPU Limit** | 500m |
| **Health Endpoint** | /health |
| **Readiness Endpoint** | /readyz |

**API Endpoints:**

```yaml
- path: /api/v1/tasks
  methods: [GET, POST]
  description: List/Create tasks
  
- path: /api/v1/tasks/{id}
  methods: [GET, PUT, DELETE]
  description: Task CRUD operations
  
- path: /health
  methods: [GET]
  description: Liveness probe
  
- path: /readyz
  methods: [GET]
  description: Readiness probe
```

**Events Published:**

```typescript
// task.created
{
  "specversion": "1.0",
  "type": "task.created",
  "source": "backend",
  "id": "uuid-here",
  "time": "2026-02-20T10:30:00Z",
  "data": {
    "task_id": "uuid",
    "title": "Task Title",
    "user_id": "user-uuid"
  }
}

// task.updated, task.deleted, task.completed follow same pattern
```

#### 15.4.2 Notification Service

**Deployment Configuration:**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: notification-service
  namespace: phase5
spec:
  replicas: 2
  selector:
    matchLabels:
      app: notification-service
  template:
    metadata:
      labels:
        app: notification-service
      annotations:
        dapr.io/enabled: "true"
        dapr.io/app-id: "notification-service"
        dapr.io/app-port: "3004"
        dapr.io/pubsub-subscribe-topics: "notifications,reminders"
    spec:
      containers:
      - name: notification-service
        image: phase5/notification-service:latest
        ports:
        - containerPort: 3004
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "500m"
```

**Subscription Configuration:**

```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: notification-subscription
  namespace: phase5
spec:
  pubsubname: pubsub
  topic: notifications
  route: /notifications
  scopes:
    - notification-service
---
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: reminder-subscription
  namespace: phase5
spec:
  pubsubname: pubsub
  topic: reminders
  route: /reminders
  scopes:
    - notification-service
```

**Event Processing:**

```typescript
// Incoming event via POST /notifications
app.post('/notifications', async (req, res) => {
  const event = req.body;
  
  // Process notification
  await sendNotification({
    type: event.type,
    recipient: event.recipient,
    message: event.message
  });
  
  res.status(200).json({ success: true });
});
```

#### 15.4.3 WebSocket Service

**Deployment Configuration:**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: websocket-service
  namespace: phase5
spec:
  replicas: 2
  selector:
    matchLabels:
      app: websocket-service
  template:
    metadata:
      labels:
        app: websocket-service
      annotations:
        dapr.io/enabled: "true"
        dapr.io/app-id: "websocket-service"
        dapr.io/app-port: "3005"
    spec:
      containers:
      - name: websocket-service
        image: phase5/websocket-service:latest
        ports:
        - containerPort: 3005
          name: http
        - containerPort: 3005
          name: ws
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "500m"
```

**WebSocket Specification:**

| Attribute | Value |
|-----------|-------|
| **Endpoint** | ws://phase5.local/ws |
| **Protocol** | WebSocket (RFC 6455) |
| **Heartbeat** | 30 seconds ping/pong |
| **Max Connections** | 1000 per pod |
| **Message Format** | JSON |

**Message Schema:**

```typescript
// Client -> Server
{
  "type": "subscribe" | "message" | "broadcast",
  "payload": {
    "channel": "string",
    "data": "any"
  }
}

// Server -> Client
{
  "type": "welcome" | "message" | "ack" | "error",
  "clientId": "string",
  "timestamp": "ISO8601",
  "data": "any"
}
```

#### 15.4.4 Recurring Service

**Deployment Configuration:**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: recurring-service
  namespace: phase5
spec:
  replicas: 2
  selector:
    matchLabels:
      app: recurring-service
  template:
    metadata:
      labels:
        app: recurring-service
      annotations:
        dapr.io/enabled: "true"
        dapr.io/app-id: "recurring-service"
        dapr.io/app-port: "3003"
    spec:
      containers:
      - name: recurring-service
        image: phase5/recurring-service:latest
        ports:
        - containerPort: 3003
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "500m"
```

**Cron Trigger Handler:**

```typescript
// Receives cron triggers from Dapr
app.post('/cron/trigger', async (req, res) => {
  const { timestamp } = req.body;
  
  // Check for recurring tasks due
  const dueTasks = await getDueRecurringTasks();
  
  for (const task of dueTasks) {
    await createTaskInstance(task);
    await publishEvent('recurring.instance.created', task);
  }
  
  res.status(200).json({ processed: dueTasks.length });
});
```

---

### 15.5 Infrastructure Services

#### 15.5.1 Redis Cache

**StatefulSet Specification:**

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: redis
  namespace: phase5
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
        readinessProbe:
          exec:
            command:
            - redis-cli
            - ping
          initialDelaySeconds: 5
          periodSeconds: 5
  volumeClaimTemplates:
  - metadata:
      name: redis-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 1Gi
```

**Service Exposure:**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: redis-master
  namespace: phase5
spec:
  ports:
  - port: 6379
    targetPort: 6379
  selector:
    app: redis
```

#### 15.5.2 PostgreSQL Database

**StatefulSet Specification:**

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: phase5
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
          value: "admin"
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
        livenessProbe:
          exec:
            command:
            - pg_isready
            - -U
            - admin
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          exec:
            command:
            - pg_isready
            - -U
            - admin
          initialDelaySeconds: 5
          periodSeconds: 5
  volumeClaimTemplates:
  - metadata:
      name: postgres-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 5Gi
```

#### 15.5.3 Redpanda (Kafka-Compatible)

**StatefulSet Specification:**

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: redpanda
  namespace: phase5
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
        - --advertise-kafka-addr
        - PLAINTEXT://redpanda-0.redpanda.phase5.svc.cluster.local:29092
        ports:
        - containerPort: 9092
          name: kafka
        - containerPort: 29092
          name: kafka-internal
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

---

### 15.6 Networking & Ingress

#### 15.6.1 Service Definitions

```yaml
# Backend Service
apiVersion: v1
kind: Service
metadata:
  name: backend
  namespace: phase5
spec:
  type: ClusterIP
  ports:
  - port: 80
    targetPort: 3001
  selector:
    app: backend

# Notification Service
apiVersion: v1
kind: Service
metadata:
  name: notification-service
  namespace: phase5
spec:
  type: ClusterIP
  ports:
  - port: 80
    targetPort: 3004
  selector:
    app: notification-service

# WebSocket Service
apiVersion: v1
kind: Service
metadata:
  name: websocket-service
  namespace: phase5
spec:
  type: ClusterIP
  ports:
  - port: 80
    targetPort: 3005
    name: http
  - port: 3005
    targetPort: 3005
    name: ws
  selector:
    app: websocket-service
```

#### 15.6.2 Ingress Configuration

```yaml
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

**Host Configuration:**
- Add to `/etc/hosts`: `<minikube-ip> phase5.local`
- Access via: `http://phase5.local`

---

### 15.7 Secrets Management

#### 15.7.1 Secret Definitions

```yaml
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

**Security Requirements:**
- No secrets in source code
- All secrets via Kubernetes Secret objects
- Dapr secret store for runtime retrieval
- Secret rotation capability

---

### 15.8 Deployment Automation

#### 15.8.1 start-local.sh Specification

```bash
#!/bin/bash
# Phase V Local Deployment Script
# Deterministic, reproducible setup

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }

# Prerequisites check
check_prerequisites() {
  log_info "Checking prerequisites..."
  
  command -v docker || { log_error "Docker not installed"; exit 1; }
  command -v minikube || { log_error "Minikube not installed"; exit 1; }
  command -v kubectl || { log_error "kubectl not installed"; exit 1; }
  command -v dapr || { log_error "Dapr CLI not installed"; exit 1; }
  
  log_info "✓ All prerequisites met"
}

# Start Minikube
start_minikube() {
  log_info "Starting Minikube..."
  
  if minikube status | grep -q "Running"; then
    log_info "Minikube already running"
  else
    minikube start --cpus=4 --memory=8192 --disk-size=40gb
  fi
  
  log_info "✓ Minikube started"
}

# Initialize Dapr
init_dapr() {
  log_info "Initializing Dapr..."
  
  if dapr status -k | grep -q "running"; then
    log_info "Dapr already installed"
  else
    dapr init -k
  fi
  
  log_info "✓ Dapr initialized"
}

# Create namespace
create_namespace() {
  log_info "Creating namespace..."
  kubectl create namespace phase5 --dry-run=client -o yaml | kubectl apply -f -
  log_info "✓ Namespace created"
}

# Deploy infrastructure
deploy_infrastructure() {
  log_info "Deploying infrastructure..."
  
  kubectl apply -f infrastructure/k8s/infrastructure/ -n phase5
  
  log_info "Waiting for Redis..."
  kubectl wait --for=condition=Ready pod/redis-0 -n phase5 --timeout=300s
  
  log_info "Waiting for PostgreSQL..."
  kubectl wait --for=condition=Ready pod/postgres-0 -n phase5 --timeout=300s
  
  log_info "✓ Infrastructure deployed"
}

# Deploy Dapr components
deploy_dapr_components() {
  log_info "Deploying Dapr components..."
  kubectl apply -f infrastructure/dapr/ -n phase5
  log_info "✓ Dapr components deployed"
}

# Build and deploy services
deploy_services() {
  log_info "Building services..."
  
  for service in backend notification-service websocket-service recurring-service; do
    if [ -d "services/$service" ]; then
      log_info "Building $service..."
      cd "services/$service"
      docker build -t phase5/$service:latest .
      minikube image load phase5/$service:latest
      cd ../..
    fi
  done
  
  log_info "Deploying services to Kubernetes..."
  kubectl apply -f infrastructure/k8s/deployments/ -n phase5
  kubectl apply -f infrastructure/k8s/services/ -n phase5
  
  log_info "Waiting for deployments..."
  kubectl wait --for=condition=available deployment --all -n phase5 --timeout=300s
  
  log_info "✓ Services deployed"
}

# Setup ingress
setup_ingress() {
  log_info "Setting up Ingress..."
  minikube addons enable ingress
  kubectl apply -f infrastructure/k8s/ingress/ -n phase5
  log_info "✓ Ingress configured"
}

# Show status
show_status() {
  echo ""
  log_info "Deployment complete!"
  echo ""
  echo "============================================"
  echo "Service Status"
  echo "============================================"
  kubectl get pods -n phase5
  echo ""
  echo "============================================"
  echo "Access URLs"
  echo "============================================"
  echo "Frontend:      http://phase5.local"
  echo "Backend API:   http://phase5.local/api/v1/tasks"
  echo "WebSocket:     ws://phase5.local/ws"
  echo "Health:        http://phase5.local/health"
  echo ""
  echo "Add to /etc/hosts: $(minikube ip) phase5.local"
}

# Main execution
main() {
  check_prerequisites
  start_minikube
  init_dapr
  create_namespace
  deploy_infrastructure
  deploy_dapr_components
  deploy_services
  setup_ingress
  show_status
}

main
```

#### 15.8.2 reset.sh Specification

```bash
#!/bin/bash
# Phase V Environment Reset Script

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }

NAMESPACE="${NAMESPACE:-phase5}"

log_warn "This will delete all Phase V resources!"
read -p "Are you sure? (y/N): " confirm

if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
  log_info "Reset cancelled"
  exit 0
fi

log_info "Deleting namespace..."
kubectl delete namespace $NAMESPACE --ignore-not-found=true

log_info "Deleting Dapr components..."
kubectl delete -f infrastructure/dapr/components.yaml --ignore-not-found=true
kubectl delete -f infrastructure/dapr/secrets.yaml --ignore-not-found=true

read -p "Stop Minikube? (y/N): " stop_minikube
if [ "$stop_minikube" = "y" ] || [ "$stop_minikube" = "Y" ]; then
  log_info "Stopping Minikube..."
  minikube stop
fi

read -p "Remove Docker images? (y/N): " clean_images
if [ "$clean_images" = "y" ] || [ "$clean_images" = "Y" ]; then
  log_info "Removing Docker images..."
  docker rmi phase5/backend:latest 2>/dev/null || true
  docker rmi phase5/notification-service:latest 2>/dev/null || true
  docker rmi phase5/websocket-service:latest 2>/dev/null || true
  docker rmi phase5/recurring-service:latest 2>/dev/null || true
fi

log_info "Reset complete!"
log_info "To start fresh: ./scripts/start-local.sh"
```

---

### 15.9 Observability & Debugging

#### 15.9.1 Log Inspection

```bash
# View all service logs
kubectl logs -n phase5 -l app=backend -f

# View specific pod logs
kubectl logs -n phase5 <pod-name> -f

# View Dapr sidecar logs
kubectl logs -n phase5 <pod-name> -c daprd -f

# View logs with timestamp
kubectl logs -n phase5 <pod-name> --timestamps=true
```

#### 15.9.2 Pod Inspection

```bash
# List all pods
kubectl get pods -n phase5

# Describe pod
kubectl describe pod <pod-name> -n phase5

# View pod events
kubectl get events -n phase5 --sort-by='.lastTimestamp'

# Execute command in pod
kubectl exec -it -n phase5 <pod-name> -- /bin/sh
```

#### 15.9.3 Dapr Dashboard

```bash
# Start Dapr dashboard
dapr dashboard -k

# Access at http://localhost:8080
```

#### 15.9.4 Metrics Access

```bash
# Port forward Prometheus
kubectl port-forward svc/prometheus 9090 -n monitoring

# Access metrics
curl http://localhost:9090/metrics

# View service metrics
curl http://localhost:9090/api/v1/query?query=up{namespace="phase5"}
```

---

### 15.10 Testing & Validation

#### 15.10.1 Health Check Validation

```bash
# Check all services
curl http://phase5.local/health

# Expected response
{
  "status": "healthy",
  "services": {
    "backend": "up",
    "notification-service": "up",
    "websocket-service": "up",
    "recurring-service": "up"
  },
  "timestamp": "2026-02-20T10:30:00Z"
}
```

#### 15.10.2 Event Flow Validation

```bash
# Publish test event
curl -X POST http://localhost:3500/v1.0/publish/pubsub/task.events \
  -H "Content-Type: application/json" \
  -d '{"type":"task.created","data":{"task_id":"test-123"}}'

# Check notification service received event
kubectl logs -n phase5 -l app=notification-service | grep "task.created"
```

#### 15.10.3 State Management Validation

```bash
# Save state via Dapr
curl -X POST http://localhost:3500/v1.0/state/statestore \
  -H "Content-Type: application/json" \
  -d '[{"key":"test:key","value":{"data":"test"}}]'

# Retrieve state
curl http://localhost:3500/v1.0/state/statestore/test:key

# Expected: {"data":"test"}
```

---

### 15.11 Compliance Checklist

#### Infrastructure Compliance
- [x] Minikube cluster with sufficient resources
- [x] Namespace isolation configured
- [x] Resource quotas defined
- [x] Network policies in place

#### Dapr Runtime Compliance
- [x] Sidecars attached to all services
- [x] Pub/Sub component configured
- [x] State Store component configured
- [x] Cron binding configured
- [x] Secret store configured
- [x] Service invocation enabled

#### Service Compliance
- [x] All services containerized
- [x] Health checks implemented
- [x] Resource limits defined
- [x] Dapr annotations configured
- [x] Independent deployment capability

#### Observability Compliance
- [x] Logging configured
- [x] Metrics endpoints exposed
- [x] Dapr dashboard available
- [x] Debug commands documented

#### Automation Compliance
- [x] start-local.sh script
- [x] reset.sh script
- [x] Deterministic setup
- [x] No manual configuration required

---

## 16. Part B Summary

The local deployment specification defines a complete production-simulation environment where:

1. **All services run as containerized workloads** in a Kubernetes cluster
2. **Dapr sidecars provide infrastructure abstraction** for messaging, state, scheduling, and secrets
3. **Event-driven communication** occurs through Dapr Pub/Sub
4. **State management** uses Dapr State Store abstraction
5. **Scheduled execution** uses Dapr Cron bindings
6. **Secrets management** uses Kubernetes Secrets via Dapr
7. **Service invocation** uses Dapr's service-to-service API
8. **Full observability** through logs, metrics, and Dapr dashboard
9. **Deterministic automation** via deployment scripts
10. **Production portability** with minimal configuration changes

This specification ensures the local environment functions as a **complete production simulation platform** for validating distributed behavior before cloud deployment.

---

**END OF PART B SPECIFICATION**

*Part B Specification Added: February 20, 2026*
*This document alongside Part A provides complete specification for Phase V Platform.*
