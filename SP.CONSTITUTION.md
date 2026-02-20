# SP.CONSTITUTION — Phase V: Advanced Cloud Deployment Architecture

## 📜 Preamble

This constitution defines the design and implementation of a **fully production-grade, cloud-native, event-driven distributed system** that transforms the existing application into a scalable microservices platform. The system supports advanced task intelligence features including recurring task automation, due-date tracking, reminder scheduling, priorities, tagging, searching, filtering, and sorting while maintaining high performance and modularity.

---

## 🎯 Vision & Goals

### Primary Objectives

1. **Event-Driven Architecture**: All major actions publish structured events to a message broker for asynchronous consumption by independent services
2. **Cloud-Native Design**: Infrastructure abstraction through a distributed application runtime layer
3. **Portability**: Deployable first in local Kubernetes, then seamlessly promoted to production-grade managed Kubernetes clusters
4. **Scalability**: Modular, independently deployable services capable of horizontal scaling
5. **Resilience**: Built-in monitoring, logging, health checks, retry mechanisms, and observability
6. **Professional Standards**: Real-world distributed backend engineering practices

---

## 🏗️ Architecture Principles

### 1. Event-Driven Communication

```
┌─────────────────────────────────────────────────────────────────┐
│                     Event Flow Architecture                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  [Task Service] ──publish──> [Dapr Pub/Sub] ──subscribe──>      │
│  [Reminder Service] ──publish──> [Message Broker]               │
│  [Recurring Service] ──publish──>                               │
│                                                                  │
│  Consumers:                                                       │
│  ├── Notification Processor                                       │
│  ├── Recurring Task Engine                                        │
│  ├── Audit Logger                                                 │
│  ├── Synchronization Handler                                      │
│  └── Analytics Processor                                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Rules:**
- All state-changing operations MUST publish events
- Services MUST NOT directly call other services for state changes
- Events MUST be structured with consistent schema
- Consumers MUST be idempotent and fault-tolerant

### 2. Infrastructure Abstraction

The platform MUST use Dapr as the distributed application runtime layer providing:

- **Pub/Sub Messaging**: Abstract message broker implementation
- **State Management**: Abstract state store (Redis, PostgreSQL, etc.)
- **Service Invocation**: Standardized inter-service communication
- **Scheduled Triggers**: Cron-based task execution
- **Secret Management**: Secure credential handling

**Benefits:**
- Application code remains clean and portable
- Infrastructure changes require configuration updates only
- No code changes needed when switching cloud providers

### 3. Service Independence

Each service MUST be:
- **Independently Deployable**: Can be deployed without affecting other services
- **Loosely Coupled**: Communicates only through events or service invocation API
- **Self-Contained**: Owns its data and business logic
- **Horizontally Scalable**: Can scale independently based on load

---

## 📐 System Architecture

### High-Level Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Kubernetes Cluster                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │
│  │    Task      │  │   Reminder   │  │   Recurring  │               │
│  │   Service    │  │   Service    │  │   Service    │               │
│  │  (Node.js)   │  │  (Node.js)   │  │  (Node.js)   │               │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘               │
│         │ Dapr Sidecar    │ Dapr Sidecar    │ Dapr Sidecar          │
│         └────────┬────────┴────────┬────────┘                       │
│                  │                 │                                 │
│         ┌────────▼─────────────────▼────────┐                       │
│         │        Dapr Runtime Layer         │                       │
│         │  ┌─────────┐  ┌──────────────┐   │                       │
│         │  │ Pub/Sub │  │ State Store  │   │                       │
│         │  └─────────┘  └──────────────┘   │                       │
│         │  ┌─────────┐  ┌──────────────┐   │                       │
│         │  │  Cron   │  │   Secrets    │   │                       │
│         │  └─────────┘  └──────────────┘   │                       │
│         └────────────────┬──────────────────┘                       │
│                          │                                          │
│         ┌────────────────▼──────────────────┐                       │
│         │       Infrastructure Layer        │                       │
│         │  ┌─────────┐  ┌──────────────┐   │                       │
│         │  │  Redis  │  │  PostgreSQL  │   │                       │
│         │  │ (Cache) │  │  (Database)  │   │                       │
│         │  └─────────┘  └──────────────┘   │                       │
│         └───────────────────────────────────┘                       │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### Service Specifications

#### Task Service
**Responsibilities:**
- CRUD operations for tasks
- Priority management
- Tag assignment and management
- Search, filter, and sort operations
- Event publishing for task changes

**Events Published:**
- `task.created`
- `task.updated`
- `task.deleted`
- `task.completed`
- `task.priority_changed`

#### Reminder Service
**Responsibilities:**
- Due-date tracking
- Reminder scheduling
- Notification dispatch
- Reminder template management

**Events Published:**
- `reminder.scheduled`
- `reminder.triggered`
- `reminder.acknowledged`
- `reminder.expired`

#### Recurring Service
**Responsibilities:**
- Recurring task pattern management
- Next instance generation
- Recurrence rule validation
- Exception handling for recurring tasks

**Events Published:**
- `recurring.instance.created`
- `recurring.pattern.updated`
- `recurring.pattern.completed`

---

## 🚀 Deployment Strategy

### Phase 1: Local Development (Kubernetes)

```yaml
# docker-compose.yml - Local Development
version: '3.8'
services:
  dapr-placement:
    image: daprio/dapr:latest
    command: ["./placement", "-port", "50005"]
  
  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
  
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: phase5
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql
  
  task-service:
    build: ./services/task-service
    ports:
      - "3001:3001"
    depends_on:
      - dapr-placement
      - redis
      - postgres
  
  reminder-service:
    build: ./services/reminder-service
    ports:
      - "3002:3002"
    depends_on:
      - dapr-placement
      - redis
  
  recurring-service:
    build: ./services/recurring-service
    ports:
      - "3003:3003"
    depends_on:
      - dapr-placement
      - redis
```

### Phase 2: Production Cloud Deployment

**Target Platforms:**
- AWS EKS (Elastic Kubernetes Service)
- Azure AKS (Azure Kubernetes Service)
- GCP GKE (Google Kubernetes Engine)

**Production Requirements:**
- Managed database (RDS, Azure SQL, Cloud SQL)
- Managed Redis (ElastiCache, Azure Cache, Memorystore)
- Managed message broker (Event Hubs, Pub/Sub, MSK)
- Container registry (ECR, ACR, GCR)
- CI/CD pipeline integration
- Monitoring and observability stack

---

## 🔧 Component Configuration

### Dapr Components

#### Pub/Sub Component (components/pubsub.yaml)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: pubsub
spec:
  type: pubsub.redis
  version: v1
  metadata:
  - name: redisHost
    value: redis:6379
  - name: redisPassword
    secretKeyRef:
      name: redis-secret
      key: password
```

#### State Store Component (components/state-store.yaml)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: state-store
spec:
  type: state.postgresql
  version: v1
  metadata:
  - name: connectionString
    secretKeyRef:
      name: postgres-secret
      key: connectionString
```

#### Cron Binding for Recurring Tasks (components/cron-binding.yaml)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: cron-trigger
spec:
  type: bindings.cron
  version: v1
  metadata:
  - name: schedule
    value: "0 * * * *"  # Every hour
  - name: direction
    value: "input"
```

#### Event Subscriptions (components/subscriptions.yaml)
```yaml
apiVersion: dapr.io/v1alpha1
kind: Subscription
metadata:
  name: task-events-subscription
spec:
  topic: task-events
  route: /tasks/events
  pubsubname: pubsub
  scopes:
    - reminder-service
    - recurring-service
```

---

## 📊 Database Schema

### Core Tables (database/init.sql)

```sql
-- Tasks Table
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    priority INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending',
    due_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    tags TEXT[],
    metadata JSONB DEFAULT '{}'
);

-- Reminders Table
CREATE TABLE reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    reminder_time TIMESTAMP WITH TIME ZONE NOT NULL,
    message TEXT NOT NULL,
    channel VARCHAR(50) DEFAULT 'notification',
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    triggered_at TIMESTAMP WITH TIME ZONE
);

-- Recurring Patterns Table
CREATE TABLE recurring_patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    pattern_type VARCHAR(50) NOT NULL,  -- daily, weekly, monthly, custom
    cron_expression VARCHAR(100),
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE,
    max_occurrences INTEGER,
    current_occurrence INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit Log Table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL,
    old_value JSONB,
    new_value JSONB,
    user_id UUID,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'
);

-- Indexes for Performance
CREATE INDEX idx_tasks_priority ON tasks(priority DESC);
CREATE INDEX idx_tasks_due_date ON tasks(due_date) WHERE status != 'completed';
CREATE INDEX idx_tasks_tags ON tasks USING GIN(tags);
CREATE INDEX idx_reminders_status ON reminders(status, reminder_time);
CREATE INDEX idx_recurring_active ON recurring_patterns(is_active) WHERE is_active = true;
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
```

---

## 🔍 Observability & Monitoring

### Health Checks

Each service MUST expose health endpoints:
- `/healthz` - Liveness probe (is the service running?)
- `/readyz` - Readiness probe (can the service accept traffic?)
- `/metrics` - Prometheus-compatible metrics

### Logging Standards

```json
{
  "timestamp": "2026-02-19T10:30:00Z",
  "level": "INFO",
  "service": "task-service",
  "trace_id": "abc123",
  "span_id": "def456",
  "event": "task.created",
  "task_id": "uuid-here",
  "user_id": "user-uuid",
  "duration_ms": 45
}
```

### Metrics to Track

- Request latency (p50, p95, p99)
- Error rates per service
- Event processing latency
- Queue depths
- Database connection pool usage
- Cache hit/miss ratios
- Service throughput (requests/second)

---

## 🔄 CI/CD Pipeline

### Pipeline Stages

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│   Code   │ -> │   Build  │ -> │   Test   │ -> │  Deploy  │ -> │  Verify  │
│  Commit  │    │  Images  │    │  Suite   │    │   Stg    │    │   Prod   │
└──────────┘    └──────────┘    └──────────┘    └──────────┘    └──────────┘
```

### GitHub Actions Workflow Example

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Build services
        run: docker-compose build
      - name: Run tests
        run: docker-compose up --abort-on-container-exit
      - name: Security scan
        run: docker scan

  deploy-staging:
    needs: build-and-test
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to staging
        run: kubectl apply -f k8s/staging/

  deploy-production:
    needs: deploy-staging
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to production
        run: kubectl apply -f k8s/production/
```

---

## 🛡️ Resilience Patterns

### Retry Mechanisms

All event consumers MUST implement:
- Exponential backoff retry strategy
- Maximum retry count (default: 3)
- Dead letter queue for failed events

### Circuit Breaker Pattern

Services MUST implement circuit breakers for:
- External API calls
- Database connections
- Inter-service communication

### Rate Limiting

Implement rate limiting to prevent:
- API abuse
- Resource exhaustion
- Cascading failures

---

## 📁 Project Structure

```
F:\phase_5\
├── components/              # Dapr component configurations
│   ├── pubsub.yaml
│   ├── state-store.yaml
│   ├── cron-binding.yaml
│   └── subscriptions.yaml
├── services/                # Microservices
│   ├── task-service/
│   ├── reminder-service/
│   └── recurring-service/
├── database/                # Database schemas and migrations
│   └── init.sql
├── history/                 # Project history and changelog
│   └── CHANGELOG.md
├── k8s/                     # Kubernetes manifests
│   ├── staging/
│   └── production/
├── .github/                 # CI/CD workflows
│   └── workflows/
├── docker-compose.yml       # Local development setup
├── SP.CONSTITUTION.md       # This document
└── README.md                # Project overview
```

---

## ✅ Compliance Checklist

### Architecture Compliance

- [ ] All services use Dapr sidecar pattern
- [ ] All state changes publish events
- [ ] Services are independently deployable
- [ ] No direct database sharing between services
- [ ] Infrastructure configuration is externalized

### Deployment Compliance

- [ ] Local Kubernetes deployment works
- [ ] Production cloud deployment documented
- [ ] CI/CD pipeline configured
- [ ] Health checks implemented
- [ ] Monitoring and logging configured

### Code Quality Compliance

- [ ] Unit tests for all services (>80% coverage)
- [ ] Integration tests for critical paths
- [ ] API documentation (OpenAPI/Swagger)
- [ ] Error handling standardized
- [ ] Logging structured and consistent

---

## 📖 Glossary

| Term | Definition |
|------|------------|
| **Dapr** | Distributed Application Runtime - provides building blocks for cloud-native apps |
| **Pub/Sub** | Publish/Subscribe messaging pattern for asynchronous communication |
| **Sidecar** | Container deployed alongside application to provide infrastructure capabilities |
| **Event-Driven** | Architecture where services communicate through events |
| **Idempotent** | Operation that can be applied multiple times without changing result |
| **Circuit Breaker** | Pattern to prevent cascading failures in distributed systems |

---

## 📝 Version History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0.0 | 2026-02-19 | System Architect | Initial constitution |
| 2.0.0 | 2026-02-20 | System Architect | Part B: Local Deployment (Minikube + Full Dapr Integration) |

---

## 🚀 Part B: Local Deployment Architecture (Minikube + Full Dapr Integration)

### B.1 Overview

This section extends the constitution with a **production-simulation local deployment** that replicates cloud-grade distributed system behaviors using Minikube and full Dapr sidecar integration.

### B.2 Extended Service Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                    Kubernetes Cluster (Minikube)                     │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │
│  │    Backend   │  │Notification  │  │  WebSocket   │               │
│  │   Service    │  │   Service    │  │   Service    │               │
│  │  (Port 3001) │  │  (Port 3004) │  │  (Port 3005) │               │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘               │
│         │ Dapr Sidecar    │ Dapr Sidecar    │ Dapr Sidecar          │
│         └────────┬────────┴────────┬────────┘                       │
│                  │                 │                                 │
│         ┌────────▼─────────────────▼────────┐                       │
│         │        Dapr Runtime Layer         │                       │
│         │  ┌─────────┐  ┌──────────────┐   │                       │
│         │  │ Pub/Sub │  │ State Store  │   │                       │
│         │  │(Redis)  │  │ (PostgreSQL) │   │                       │
│         │  └─────────┘  └──────────────┘   │                       │
│         │  ┌─────────┐  ┌──────────────┐   │                       │
│         │  │  Cron   │  │   Secrets    │   │                       │
│         │  │ Binding │  │   Manager    │   │                       │
│         │  └─────────┘  └──────────────┘   │                       │
│         └────────────────┬──────────────────┘                       │
│                          │                                          │
│         ┌────────────────▼──────────────────┐                       │
│         │       Infrastructure Layer        │                       │
│         │  ┌─────────┐  ┌──────────────┐   │                       │
│         │  │  Redis  │  │  PostgreSQL  │   │                       │
│         │  │ (Cache) │  │  (Database)  │   │                       │
│         │  └─────────┘  └──────────────┘   │                       │
│         │  ┌──────────────────────────┐   │                       │
│         │  │   Redpanda (Kafka)       │   │                       │
│         │  │   Event Streaming        │   │                       │
│         │  └──────────────────────────┘   │                       │
│         └───────────────────────────────────┘                       │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### B.3 Extended Services

#### Backend Service (Core API)
**Port:** 3001  
**Responsibilities:**
- Task CRUD operations
- Priority management
- Tag assignment and management
- Search, filter, and sort operations
- Event publishing via Dapr Pub/Sub

**Events Published:**
- `task.created`
- `task.updated`
- `task.deleted`
- `task.completed`
- `task.priority_changed`

#### Notification Service
**Port:** 3004  
**Responsibilities:**
- Dapr Pub/Sub event subscription
- Multi-channel notification delivery (email, push, SMS)
- Notification templating
- Delivery retry logic

**Subscriptions:**
- `notifications` - General notification events
- `reminders` - Reminder trigger events
- `task.completed` - Completion notifications

**Events Published:**
- `notification.sent`
- `notification.failed`
- `notification.delivered`

#### WebSocket Service
**Port:** 3005  
**Responsibilities:**
- Real-time bidirectional communication
- Client connection management
- Live broadcast to connected clients
- Redis-backed pub/sub for multi-instance sync

**Endpoints:**
- `WS /ws` - WebSocket connection endpoint
- `POST /api/v1/broadcast` - Broadcast to all clients

**Events Published:**
- `client.connected`
- `client.disconnected`
- `message.broadcast`

#### Recurring Service
**Port:** 3003  
**Responsibilities:**
- Recurring task pattern management
- Cron-based instance generation
- Dapr cron binding integration
- Next occurrence calculation

**Events Published:**
- `recurring.instance.created`
- `recurring.pattern.updated`
- `recurring.pattern.completed`

### B.4 Dapr Components Configuration

#### Pub/Sub Component (Redis)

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
  - name: redisType
    value: "redis"
```

#### State Store Component (PostgreSQL)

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
```

#### Cron Binding for Scheduled Tasks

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
    value: "@every 1m"  # Trigger every minute for reminder checks
  - name: direction
    value: "input"
```

#### Kafka Pub/Sub (Redpanda)

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kafka-pubsub
  namespace: phase5
spec:
  type: pubsub.kafka
  version: v1
  metadata:
  - name: brokers
    value: "redpanda-0.redpanda.phase5.svc.cluster.local:9092"
  - name: authType
    value: "none"
  - name: consumerGroup
    value: "phase5-services"
  - name: publishMaxBytes
    value: "1048576"
```

### B.5 Event Subscriptions

```yaml
# Task Events Subscription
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

# Reminder Events Subscription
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

# WebSocket Broadcast Subscription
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

### B.6 Kubernetes Deployment Specifications

#### Backend Deployment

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
        dapr.io/log-level: "info"
    spec:
      containers:
      - name: backend
        image: phase5/backend:latest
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
            path: /health
            port: 3001
          initialDelaySeconds: 5
          periodSeconds: 5
```

#### Notification Service Deployment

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

#### WebSocket Service Deployment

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

### B.7 Infrastructure as Code

#### Redis StatefulSet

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
  volumeClaimTemplates:
  - metadata:
      name: redis-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 1Gi
```

#### PostgreSQL StatefulSet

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
  volumeClaimTemplates:
  - metadata:
      name: postgres-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 5Gi
```

#### Redpanda (Kafka) Deployment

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

### B.8 Secrets Management

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: phase5-secrets
  namespace: phase5
type: Opaque
stringData:
  database-url: "postgresql://admin:password@postgres.phase5.svc.cluster.local:5432/phase5"
  jwt-secret: "production-secret-key-change-me"
  redis-password: "redis-password"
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

### B.9 Ingress Configuration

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

### B.10 Observability Stack

#### Prometheus ServiceMonitor

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: phase5-services
  namespace: phase5
  labels:
    app: phase5
spec:
  selector:
    matchLabels:
      app: phase5
  endpoints:
  - port: metrics
    interval: 15s
    path: /metrics
  namespaceSelector:
    matchNames:
    - phase5
```

#### Grafana Dashboard ConfigMap

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: grafana-dashboard
  namespace: phase5
data:
  phase5-dashboard.json: |
    {
      "dashboard": {
        "title": "Phase V Platform Metrics",
        "panels": [
          {
            "title": "Request Rate",
            "targets": [{"expr": "rate(http_requests_total[5m])"}]
          },
          {
            "title": "Error Rate",
            "targets": [{"expr": "rate(http_requests_total{status=~"5.."}[5m])"}]
          },
          {
            "title": "Latency (p95)",
            "targets": [{"expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))"}]
          }
        ]
      }
    }
```

### B.11 Deployment Scripts

#### start-local.sh

```bash
#!/bin/bash
set -e

echo "Starting Phase V Local Deployment..."

# Start Minikube
minikube start --cpus=4 --memory=8192

# Initialize Dapr
dapr init -k

# Create namespace
kubectl create namespace phase5

# Deploy infrastructure
kubectl apply -f infrastructure/k8s/infrastructure/ -n phase5

# Wait for infrastructure
kubectl wait --for=condition=Ready pod/redis-0 -n phase5 --timeout=300s
kubectl wait --for=condition=Ready pod/postgres-0 -n phase5 --timeout=300s

# Deploy Dapr components
kubectl apply -f infrastructure/dapr/ -n phase5

# Build and deploy services
for service in backend notification-service websocket-service recurring-service; do
  cd services/$service
  docker build -t phase5/$service:latest .
  minikube image load phase5/$service:latest
  cd ../..
done

kubectl apply -f infrastructure/k8s/deployments/ -n phase5
kubectl apply -f infrastructure/k8s/services/ -n phase5

# Enable ingress
minikube addons enable ingress
kubectl apply -f infrastructure/k8s/ingress/ -n phase5

echo "Deployment complete!"
kubectl get all -n phase5
```

#### reset.sh

```bash
#!/bin/bash
set -e

echo "Resetting Phase V Environment..."

kubectl delete namespace phase5
kubectl delete -f infrastructure/dapr/components.yaml --ignore-not-found
kubectl delete -f infrastructure/dapr/secrets.yaml --ignore-not-found

read -p "Stop Minikube? (y/N): " stop
if [ "$stop" = "y" ]; then
  minikube stop
fi

echo "Reset complete!"
```

### B.12 Compliance Checklist - Part B

#### Infrastructure Compliance
- [x] Minikube cluster configured
- [x] Dapr sidecars deployed with all services
- [x] Redis cache deployed
- [x] PostgreSQL database deployed
- [x] Redpanda (Kafka) event streaming deployed
- [x] NGINX Ingress configured

#### Dapr Components Compliance
- [x] Pub/Sub component (Redis)
- [x] State Store component (PostgreSQL)
- [x] Cron binding for scheduled tasks
- [x] Kafka pub/sub (Redpanda)
- [x] Event subscriptions configured
- [x] Secrets management via Kubernetes

#### Service Compliance
- [x] Backend service with Dapr integration
- [x] Notification service with Pub/Sub subscription
- [x] WebSocket service for real-time sync
- [x] Recurring service with cron binding
- [x] All services independently deployable
- [x] Health checks on all services
- [x] Resource limits configured

#### Observability Compliance
- [x] Prometheus metrics endpoints
- [x] Grafana dashboards
- [x] Structured logging
- [x] Distributed tracing ready
- [x] Service monitoring configured

#### Automation Compliance
- [x] start-local.sh for automated deployment
- [x] deploy.sh for production deployment
- [x] reset.sh for environment reset
- [x] Deterministic, reproducible setup
- [x] No manual steps required

---

**Part B constitution extends and complements Part A. All Part A requirements remain in effect and are enhanced by Part B specifications.**

*Part B Added: February 20, 2026*

---

## 🔐 Security Considerations

1. **Secrets Management**: All secrets stored in Dapr secret stores, never in code
2. **Network Policies**: Kubernetes network policies restrict inter-service communication
3. **Authentication**: JWT tokens for user authentication
4. **Authorization**: Role-based access control (RBAC) for all operations
5. **Encryption**: TLS for all inter-service communication
6. **Audit Logging**: All actions logged for compliance and forensics

---

## 🎓 Development Guidelines

### Setting Up Local Environment

```bash
# Clone repository
git clone <repository-url>
cd phase_5

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Run tests
docker-compose run --rm task-service npm test
```

### Adding a New Service

1. Create service directory under `services/`
2. Implement Dapr sidecar integration
3. Define event subscriptions in `components/subscriptions.yaml`
4. Add health check endpoints
5. Configure monitoring and logging
6. Write unit and integration tests
7. Update documentation

---

## 📞 Support & Maintenance

For issues, questions, or contributions:
1. Check existing documentation
2. Review architecture decisions in history folder
3. Open issue in repository
4. Follow contribution guidelines

---

**This constitution serves as the governing document for Phase V architecture implementation. All development MUST align with these principles and standards.**

*Last Updated: February 19, 2026*


---

## 🚀 Part C: Cloud Deployment & Production Architecture

### C.1 Overview

This section defines the **production-grade cloud deployment architecture** for Phase V platform. The system is designed for deployment on managed Kubernetes services (DigitalOcean DOKS, Google GKE, or Azure AKS) with full Dapr integration, Kafka messaging, CI/CD automation, and comprehensive monitoring.

**Deployment Targets:**
- DigitalOcean Kubernetes (DOKS) - Recommended for startups
- Google Kubernetes Engine (GKE) - Enterprise grade
- Azure Kubernetes Service (AKS) - Microsoft ecosystem

---

### C.2 Objectives

#### Primary Goals

1. **Production-Ready Deployment**: Deploy fully functional microservices on managed Kubernetes
2. **Cloud-Native Architecture**: Leverage managed services for database, caching, and messaging
3. **Automated CI/CD**: GitHub Actions-based automated build, test, and deployment
4. **Observability**: Comprehensive logging, monitoring, and alerting
5. **Scalability**: Auto-scaling based on load with horizontal pod autoscaler
6. **Security**: Secrets management, network policies, and RBAC

#### Success Criteria

- [ ] All services deployed and healthy in cloud Kubernetes
- [ ] Dapr components configured (Pub/Sub, State Store, Bindings)
- [ ] Kafka/Redpanda messaging operational
- [ ] CI/CD pipeline automated (build → test → deploy)
- [ ] Monitoring dashboards active (Grafana/Prometheus)
- [ ] Alerts configured for critical metrics
- [ ] Rollback mechanism tested and working

---

### C.3 Architecture Agents

#### C.3.1 Deployment Agent

**Responsibilities:**
- Kubernetes cluster provisioning and configuration
- Dapr control plane deployment
- Service deployments with sidecar injection
- Infrastructure as Code (Terraform/Helm)
- Environment configuration management

**Permissions:**
- Full access to Kubernetes cluster API
- Read/write access to container registry
- Access to cloud provider API (Droplet/VM management)
- Secret management access (Vault/Cloud Secrets)

**Tools:**
```yaml
kubectl: Kubernetes CLI for cluster management
helm: Package manager for Kubernetes charts
terraform: Infrastructure as Code
dapr: Dapr CLI for component deployment
```

**Configuration:**
```yaml
# deployment-agent-config.yaml
agent:
  name: deployment-agent
  version: 1.0.0
  permissions:
    kubernetes:
      - create
      - update
      - delete
      - get
      - list
    registry:
      - push
      - pull
    secrets:
      - read
      - write
      - rotate
  cloudProvider: digitalOcean # or googleCloud, azure
  cluster:
    name: phase5-production
    region: nyc1
    nodeCount: 3
    nodeSize: s-2vcpu-4gb
```

---

#### C.3.2 Messaging Agent

**Responsibilities:**
- Kafka/Redpanda cluster management
- Topic creation and configuration
- Pub/Sub component integration
- Event schema validation
- Message routing and filtering
- Dead letter queue management

**Permissions:**
- Read/write access to Kafka brokers
- Topic management (create, delete, configure)
- Consumer group management
- Schema registry access

**Tools:**
```yaml
kafka-cli: Kafka command-line interface
redpanda: Kafka-compatible streaming
dapr-pubsub: Dapr Pub/Sub integration
schema-registry: Event schema management
```

**Configuration:**
```yaml
# messaging-agent-config.yaml
agent:
  name: messaging-agent
  version: 1.0.0
  permissions:
    kafka:
      - topic:create
      - topic:delete
      - topic:configure
      - consumer-group:manage
      - message:publish
      - message:consume
  kafka:
    brokers:
      - phase5-kafka-0.phase5-kafka-headless.default.svc.cluster.local:9092
      - phase5-kafka-1.phase5-kafka-headless.default.svc.cluster.local:9092
      - phase5-kafka-2.phase5-kafka-headless.default.svc.cluster.local:9092
    schemaRegistry: http://schema-registry:8081
    topics:
      - name: task.events
        partitions: 6
        replicationFactor: 3
      - name: reminder.events
        partitions: 3
        replicationFactor: 3
      - name: notification.events
        partitions: 3
        replicationFactor: 3
      - name: recurring.events
        partitions: 3
        replicationFactor: 3
  dapr:
    pubsubComponent: kafka-pubsub
    stateComponent: postgres-statestore
```

---

#### C.3.3 CI/CD Agent

**Responsibilities:**
- Automated build pipeline execution
- Test suite execution (unit, integration, e2e)
- Container image build and push
- Kubernetes deployment automation
- Rollback on failure
- Environment promotion (staging → production)

**Permissions:**
- GitHub repository access (read/write)
- Container registry push/pull
- Kubernetes cluster deploy access
- Secret read access for deployment
- Slack/notification service access

**Tools:**
```yaml
github-actions: CI/CD workflow engine
docker: Container image build
kubectl: Kubernetes deployment
helm: Chart-based deployments
dapr: Component deployment
```

**Pipeline Configuration:**
```yaml
# .github/workflows/ci-cd.yml
name: Phase V CI/CD Pipeline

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
      
      - name: Build services
        run: npm run build
      
      - name: Security scan
        run: npm audit

  build-images:
    needs: build-and-test
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [backend, notification-service, websocket-service, recurring-service]
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker image
        run: |
          docker build -t ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:${{ github.sha }} services/${{ matrix.service }}
      
      - name: Push to registry
        run: |
          echo ${{ secrets.GITHUB_TOKEN }} | docker login ghcr.io -u ${{ github.actor }} --password-stdin
          docker push ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:${{ github.sha }}

  deploy-staging:
    needs: build-images
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure kubectl
        uses: azure/k8s-set-context@v3
        with:
          method: kubeconfig
          kubeconfig: ${{ secrets.KUBE_CONFIG_STAGING }}
      
      - name: Deploy to staging
        run: |
          kubectl apply -f k8s/staging/
          dapr apply -f components/
      
      - name: Health check
        run: |
          kubectl wait --for=condition=available deployment --all -n phase5-staging --timeout=300s

  deploy-production:
    needs: deploy-staging
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure kubectl
        uses: azure/k8s-set-context@v3
        with:
          method: kubeconfig
          kubeconfig: ${{ secrets.KUBE_CONFIG_PRODUCTION }}
      
      - name: Deploy to production
        run: |
          kubectl apply -f k8s/production/
          dapr apply -f components/
      
      - name: Health check
        run: |
          kubectl wait --for=condition=available deployment --all -n phase5-production --timeout=300s
      
      - name: Notify success
        uses: slackapi/slack-github-action@v1.23.0
        with:
          payload: |
            {
              "text": "Phase V Production Deployment Successful! 🚀",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "*Deployment Successful*\nEnvironment: Production\nCommit: ${{ github.sha }}"
                  }
                }
              ]
            }
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

---

#### C.3.4 Monitoring Agent

**Responsibilities:**
- Metrics collection (Prometheus)
- Log aggregation (ELK/Loki)
- Dashboard creation (Grafana)
- Alert configuration (Alertmanager)
- Distributed tracing (Jaeger/Zipkin)
- Health check monitoring

**Permissions:**
- Read-only access to cluster metrics
- Read access to service logs
- Read access to Dapr metrics
- Alert notification channels (Slack, Email, PagerDuty)

**Tools:**
```yaml
prometheus: Metrics collection
grafana: Visualization and dashboards
alertmanager: Alert routing
elasticsearch: Log storage
loki: Lightweight logging
jaeger: Distributed tracing
```

**Configuration:**
```yaml
# monitoring-agent-config.yaml
agent:
  name: monitoring-agent
  version: 1.0.0
  permissions:
    metrics:
      - read
      - query
    logs:
      - read
      - search
    alerts:
      - create
      - update
      - delete
  prometheus:
    scrapeInterval: 15s
    evaluationInterval: 15s
    scrapeTargets:
      - phase5-backend.phase5.svc.cluster.local:9090
      - phase5-notification-service.phase5.svc.cluster.local:9090
      - phase5-websocket-service.phase5.svc.cluster.local:9090
      - phase5-recurring-service.phase5.svc.cluster.local:9090
  grafana:
    dashboards:
      - name: Phase V Overview
        uid: phase5-overview
      - name: Dapr Metrics
        uid: dapr-metrics
      - name: Kafka Metrics
        uid: kafka-metrics
  alertmanager:
    receivers:
      - name: slack
        slack_configs:
          - api_url: ${{ secrets.SLACK_WEBHOOK_URL }}
            channel: '#alerts'
      - name: email
        email_configs:
          - to: ops@phase5.io
    routes:
      - match:
          severity: critical
        receiver: slack
        continue: true
      - match:
          severity: warning
        receiver: email
```

---

### C.4 Rules & Permissions

#### C.4.1 Security Rules

**Secrets Management:**
```yaml
# All secrets MUST be stored securely
rules:
  secrets:
    storage: cloud-provider-secrets-manager # or HashiCorp Vault
    encryption: AES-256
    rotation: 90days
    access:
      - deployment-agent: read-write
      - ci-cd-agent: read-only
      - monitoring-agent: read-only (specific secrets)
  
  tokens:
    github-token: ${{ secrets.GITHUB_TOKEN }}
    kubeconfig: ${{ secrets.KUBE_CONFIG }}
    docker-registry: ${{ secrets.DOCKER_REGISTRY_TOKEN }}
    slack-webhook: ${{ secrets.SLACK_WEBHOOK_URL }}
    database-password: ${{ secrets.DB_PASSWORD }}
```

**Network Policies:**
```yaml
# Network isolation between services
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: phase5-network-policy
  namespace: phase5-production
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              name: ingress-nginx
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              name: kube-system
```

**RBAC Configuration:**
```yaml
# Role-Based Access Control
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: phase5-deployment-role
  namespace: phase5-production
rules:
  - apiGroups: ["", "apps", "dapr.io"]
    resources: ["deployments", "services", "pods", "components"]
    verbs: ["get", "list", "create", "update", "delete"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: phase5-deployment-binding
  namespace: phase5-production
subjects:
  - kind: ServiceAccount
    name: deployment-agent-sa
    namespace: phase5-production
roleRef:
  kind: Role
  name: phase5-deployment-role
  apiGroup: rbac.authorization.k8s.io
```

---

#### C.4.2 Dapr Integration Rules

**Service Invocation:**
```yaml
# All service-to-service calls MUST use Dapr
rules:
  dapr:
    service-invocation:
      enabled: true
      mTLS: true
      retryPolicy:
        maxRetries: 3
        initialInterval: 1s
        maxInterval: 10s
      timeout: 30s
    
    pubsub:
      enabled: true
      component: kafka-pubsub
      ackTimeout: 30s
    
    state:
      enabled: true
      component: postgres-statestore
      consistency: strong
```

**Component Configuration:**
```yaml
# Dapr components MUST be versioned and validated
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: kafka-pubsub
  namespace: phase5-production
  annotations:
    version: 1.0.0
    validated-by: messaging-agent
spec:
  type: pubsub.kafka
  version: v1
  metadata:
    - name: brokers
      value: "phase5-kafka-headless:9092"
    - name: authType
      value: "none"
```

---

### C.5 Agent Interactions

#### C.5.1 Interaction Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    CI/CD Agent                                   │
│  1. Code Push → 2. Build → 3. Test → 4. Deploy Trigger          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Deployment Agent                                │
│  5. Cluster Setup → 6. Dapr Deploy → 7. Services Deploy         │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Messaging Agent                                 │
│  8. Kafka Topics → 9. Pub/Sub Config → 10. Event Routing        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Monitoring Agent                               │
│  11. Metrics Collect → 12. Logs Aggregate → 13. Alerts          │
└─────────────────────────────────────────────────────────────────┘
```

#### C.5.2 Communication Protocol

**Event-Driven Communication:**
```yaml
# Agent communication via Dapr Pub/Sub
events:
  deployment:
    - deployment.started
    - deployment.completed
    - deployment.failed
    - deployment.rolled-back
  
  messaging:
    - topics.configured
    - events.published
    - events.consumed
    - dlq.message-received
  
  cicd:
    - build.started
    - build.completed
    - tests.passed
    - tests.failed
    - deployment.triggered
  
  monitoring:
    - alert.triggered
    - metric.threshold-exceeded
    - health.check-failed
```

---

### C.6 Expected Outcomes

#### C.6.1 Deployment Outcomes

**Infrastructure:**
- [ ] Kubernetes cluster provisioned (3+ nodes)
- [ ] Dapr control plane running (5 components)
- [ ] Kafka cluster operational (3 brokers)
- [ ] PostgreSQL managed database
- [ ] Redis managed cache
- [ ] Ingress controller configured
- [ ] TLS certificates installed

**Services:**
- [ ] Backend service deployed (3 replicas)
- [ ] Notification service deployed (2 replicas)
- [ ] WebSocket service deployed (2 replicas)
- [ ] Recurring service deployed (2 replicas)
- [ ] All services healthy and responding
- [ ] Dapr sidecars injected

**Messaging:**
- [ ] Kafka topics created (4+ topics)
- [ ] Dapr Pub/Sub configured
- [ ] Event subscriptions active
- [ ] Dead letter queue configured

#### C.6.2 CI/CD Outcomes

**Pipeline:**
- [ ] Automated build on code push
- [ ] Test execution (unit, integration, e2e)
- [ ] Container image build and push
- [ ] Staging deployment automated
- [ ] Production deployment (manual approval)
- [ ] Rollback mechanism tested

**Quality Gates:**
- [ ] Code coverage > 80%
- [ ] Security scan clean
- [ ] Performance tests passing
- [ ] Integration tests passing

#### C.6.3 Monitoring Outcomes

**Observability:**
- [ ] Prometheus scraping all services
- [ ] Grafana dashboards created
- [ ] Alerts configured (critical, warning)
- [ ] Log aggregation working
- [ ] Distributed tracing enabled

**Dashboards:**
- [ ] Phase V Overview Dashboard
- [ ] Service Health Dashboard
- [ ] Dapr Metrics Dashboard
- [ ] Kafka Metrics Dashboard
- [ ] Error Rate Dashboard

---

### C.7 Constraints

#### C.7.1 Cloud Provider Constraints

**DigitalOcean (DOKS):**
```yaml
constraints:
  minNodeCount: 3
  maxNodeCount: 10
  nodeSize: s-2vcpu-4gb (minimum)
  storage: 100GB (minimum)
  region: nyc1, sfo2, lon1
  quota:
    maxLoadBalancers: 5
    maxVolumes: 10
    maxFloatingIPs: 5
```

**Google Cloud (GKE):**
```yaml
constraints:
  minNodeCount: 3
  maxNodeCount: 20
  nodeSize: e2-standard-2 (minimum)
  storage: 100GB (minimum)
  region: us-central1, europe-west1
  quota:
    maxClusters: 5
    maxNodesPerCluster: 100
```

**Azure (AKS):**
```yaml
constraints:
  minNodeCount: 3
  maxNodeCount: 20
  nodeSize: Standard_B2s (minimum)
  storage: 100GB (minimum)
  region: eastus, westeurope
  quota:
    maxClusters: 10
    maxNodesPerCluster: 100
```

---

#### C.7.2 Security Constraints

**Mandatory Security:**
```yaml
security:
  mTLS: required-for-all-services
  secrets-encryption: AES-256
  network-policies: enabled
  rbac: enabled
  pod-security-policy: restricted
  image-scan: required-before-deploy
  vulnerability-scan: required
```

**Compliance:**
```yaml
compliance:
  data-encryption: at-rest-and-in-transit
  audit-logging: enabled
  access-review: quarterly
  penetration-testing: annual
  backup: daily
  disaster-recovery: tested-quarterly
```

---

#### C.7.3 CI/CD Constraints

**Pipeline Requirements:**
```yaml
cicd:
  maxBuildTime: 15minutes
  maxTestTime: 10minutes
  maxDeployTime: 5minutes
  rollbackTime: 5minutes
  approval-required-for: production
  environments:
    - staging (auto-deploy)
    - production (manual-approval)
```

**Failure Handling:**
```yaml
failure-handling:
  build-failure: notify-team, stop-pipeline
  test-failure: notify-team, stop-pipeline
  deploy-failure: auto-rollback, notify-team
  health-check-failure: auto-rollback, notify-team
  timeout: 30minutes (max)
```

---

### C.8 Deployment Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                     Cloud Provider (DigitalOcean/GCP/Azure)         │
├────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │              Kubernetes Cluster (DOKS/GKE/AKS)            │     │
│  │                                                            │     │
│  │  ┌──────────────────────────────────────────────────┐    │     │
│  │  │            Dapr Control Plane                     │    │     │
│  │  │  - Operator    - Placement    - Sentry           │    │     │
│  │  │  - Sidecar Injector    - Dashboard               │    │     │
│  │  └──────────────────────────────────────────────────┘    │     │
│  │                                                            │     │
│  │  ┌──────────────────────────────────────────────────┐    │     │
│  │  │         Phase V Services (Namespace)              │    │     │
│  │  │                                                   │    │     │
│  │  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ │    │     │
│  │  │  │Backend  │ │Notif.   │ │WebSocket│ │Recurring│ │    │     │
│  │  │  │+ Dapr   │ │+ Dapr   │ │+ Dapr   │ │+ Dapr   │ │    │     │
│  │  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ │    │     │
│  │  │                                                   │    │     │
│  │  └──────────────────────────────────────────────────┘    │     │
│  │                                                            │     │
│  │  ┌──────────────────────────────────────────────────┐    │     │
│  │  │         Kafka Cluster (3 Brokers)                 │    │     │
│  │  │  - Topic: task.events                             │    │     │
│  │  │  - Topic: reminder.events                         │    │     │
│  │  │  - Topic: notification.events                     │    │     │
│  │  │  - Topic: recurring.events                        │    │     │
│  │  └──────────────────────────────────────────────────┘    │     │
│  │                                                            │     │
│  │  ┌──────────────────────────────────────────────────┐    │     │
│  │  │         Monitoring Stack                          │    │     │
│  │  │  - Prometheus (Metrics)                           │    │     │
│  │  │  - Grafana (Dashboards)                           │    │     │
│  │  │  - Alertmanager (Alerts)                          │    │     │
│  │  │  - Loki/ELK (Logging)                             │    │     │
│  │  │  - Jaeger (Tracing)                               │    │     │
│  │  └──────────────────────────────────────────────────┘    │     │
│  └──────────────────────────────────────────────────────────┘     │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────┐     │
│  │         Managed Services                                  │     │
│  │  - Managed PostgreSQL (Database)                         │     │
│  │  - Managed Redis (Cache)                                 │     │
│  │  - Container Registry                                    │     │
│  │  - Load Balancer                                         │     │
│  └──────────────────────────────────────────────────────────┘     │
│                                                                     │
└────────────────────────────────────────────────────────────────────┘
```

---

### C.9 Quick Start - Cloud Deployment

#### Step 1: Provision Kubernetes Cluster

```bash
# DigitalOcean (doctl)
doctl kubernetes cluster create phase5-production \
  --region nyc1 \
  --version 1.28.2-do.0 \
  --count 3 \
  --size s-2vcpu-4gb

# Google Cloud (gcloud)
gcloud container clusters create phase5-production \
  --zone us-central1-a \
  --num-nodes 3 \
  --machine-type e2-standard-2

# Azure (az)
az aks create \
  --resource-group phase5-rg \
  --name phase5-production \
  --node-count 3 \
  --node-vm-size Standard_B2s
```

#### Step 2: Install Dapr

```bash
dapr init -k \
  --namespace phase5-production \
  --enable-ha \
  --enable-mtls
```

#### Step 3: Deploy Kafka

```bash
helm repo add bitnami https://charts.bitnami.com/bitnami
helm install phase5-kafka bitnami/kafka \
  --namespace phase5-production \
  --set replicaCount=3 \
  --set persistence.size=10Gi
```

#### Step 4: Deploy Services

```bash
kubectl apply -f k8s/production/
kubectl apply -f infrastructure/dapr/components/
```

#### Step 5: Verify Deployment

```bash
# Check all pods
kubectl get pods -n phase5-production

# Check Dapr components
kubectl get components -n phase5-production

# Check services
kubectl get services -n phase5-production
```

---

**Part C constitution defines the complete cloud deployment architecture. All production deployments MUST follow these specifications.**

*Part C Added: February 20, 2026*
