# Phase V Agent Skills Directory

**Document Version:** 1.0.0  
**Date:** February 19, 2026  
**Purpose:** Comprehensive skills and capabilities documentation for all Phase V specialized agents

---

## Table of Contents

1. [Overview](#overview)
2. [Gateway & Security Agents](#gateway--security-agents)
3. [Event & Messaging Agents](#event--messaging-agents)
4. [Service & Orchestration Agents](#service--orchestration-agents)
5. [Monitoring & Observability Agents](#monitoring--observability-agents)
6. [Data & Cache Agents](#data--cache-agents)
7. [Task Intelligence Agents](#task-intelligence-agents)
8. [Reliability & Recovery Agents](#reliability--recovery-agents)
9. [Synchronization Agents](#synchronization-agents)
10. [Utility Agents](#utility-agents)
11. [Agent Selection Guide](#agent-selection-guide)

---

## Overview

The Phase V platform utilizes **29 specialized agents**, each designed for specific responsibilities within the event-driven, cloud-native architecture. This document provides detailed skills, capabilities, and use cases for each agent.

### Agent Categories

| Category | Count | Purpose |
|----------|-------|---------|
| Gateway & Security | 3 | API gateway, authentication, rate limiting |
| Event & Messaging | 3 | Event routing, Kafka integration, schema validation |
| Service & Orchestration | 4 | Service coordination, workflow orchestration |
| Monitoring & Observability | 5 | Health checks, metrics, logging, alerts |
| Data & Cache | 3 | State management, caching, search |
| Task Intelligence | 4 | Task management, reminders, recurring tasks |
| Reliability & Recovery | 3 | Retry mechanisms, recovery, audit logging |
| Synchronization | 2 | Real-time sync, conflict resolution |
| Utility | 2 | Optimization, intelligence |

---

## Gateway & Security Agents

### 1. api-gateway-agent

**Purpose:** API gateway functionality for microservices architecture

#### Skills & Capabilities

- **Request Routing**
  - Route incoming requests to appropriate microservices
  - Path-based routing configuration
  - Load balancing across service instances
  - Sticky session management

- **Authentication Validation**
  - JWT token validation at gateway level
  - OAuth2/OIDC integration
  - API key validation
  - Session management

- **Rate Limiting**
  - Configure rate limiting rules per endpoint
  - User-based rate limiting
  - IP-based rate limiting
  - Quota management

- **Request/Response Transformation**
  - Header manipulation
  - Payload transformation
  - Protocol translation (HTTP/gRPC)
  - Response compression

- **API Versioning**
  - URL-based versioning
  - Header-based versioning
  - Backward compatibility management

#### Use Cases

```
1. User: "I need to create an API gateway for my microservices"
   → Use api-gateway-agent to design gateway configuration

2. User: "How should I validate JWT tokens at the gateway level?"
   → Use api-gateway-agent to provide authentication validation strategy

3. User: "My API is getting too many requests, need rate limiting"
   → Use api-gateway-agent to configure rate limiting rules

4. User: "Set up request routing for our order processing pipeline"
   → Use api-gateway-agent to configure routing rules
```

#### Configuration Example

```yaml
# Gateway Configuration
apiVersion: gateway.phase5.io/v1
kind: APIGateway
metadata:
  name: phase5-gateway
spec:
  routes:
  - path: /api/v1/tasks
    service: task-service
    methods: [GET, POST, PUT, DELETE]
    rateLimit:
      requests: 100
      window: 60s
    auth:
      required: true
      type: jwt
```

---

### 2. security-guardian

**Purpose:** API gateway security guard for authentication and authorization

#### Skills & Capabilities

- **Token Validation**
  - JWT token verification
  - Token expiration checking
  - Token revocation validation
  - Refresh token handling

- **Permission Checks**
  - Role-Based Access Control (RBAC)
  - Attribute-Based Access Control (ABAC)
  - Resource-level permissions
  - Action-level permissions

- **Rate Limiting & Abuse Prevention**
  - Request rate limiting
  - Burst protection
  - IP-based blocking
  - User-based throttling

- **Endpoint Security**
  - Input validation
  - SQL injection prevention
  - XSS protection
  - CSRF token validation

- **Security Headers**
  - CORS configuration
  - Content Security Policy
  - HSTS enforcement
  - Security header injection

#### Use Cases

```
1. User: "Validate this JWT token"
   → Use security-guardian to verify token authenticity

2. User: "Check if user has permission to access this resource"
   → Use security-guardian to perform permission check

3. User: "Implement rate limiting to prevent API abuse"
   → Use security-guardian to configure rate limiting

4. User: "Secure this API endpoint"
   → Use security-guardian to apply security policies
```

#### Security Policies

```yaml
# Security Policy Configuration
apiVersion: security.phase5.io/v1
kind: SecurityPolicy
metadata:
  name: api-security-policy
spec:
  authentication:
    type: jwt
    issuer: https://auth.phase5.io
    audience: https://api.phase5.io
  authorization:
    type: rbac
    roles:
      admin: ["*"]
      user: ["tasks:read:own", "tasks:write:own"]
  rateLimit:
    requests: 100
    window: 60s
    burst: 20
```

---

### 3. rate-limiter

**Purpose:** Protect APIs from overload and implement request rate limiting

#### Skills & Capabilities

- **Rate Limiting Algorithms**
  - Token bucket algorithm
  - Leaky bucket algorithm
  - Fixed window counter
  - Sliding window log
  - Distributed rate limiting

- **Spam Detection**
  - Pattern recognition
  - Frequency analysis
  - IP reputation checking
  - User behavior analysis

- **Abuse Prevention**
  - DDoS protection
  - Brute force prevention
  - Credential stuffing detection
  - Bot detection

- **Quota Management**
  - User quotas
  - API key quotas
  - Tier-based limits
  - Quota reset scheduling

- **Dynamic Rate Adjustment**
  - Load-based adjustment
  - Time-based adjustment
  - User tier adjustment
  - Adaptive rate limiting

#### Use Cases

```
1. User: "I need to add rate limiting to my login endpoint"
   → Use rate-limiter to configure appropriate rate limiting rules

2. User: "We're seeing suspicious traffic patterns on our API"
   → Use rate-limiter to analyze and implement abuse detection

3. User: "Setting up payment processing endpoint"
   → Use rate-limiter to configure strict rate limits and fraud detection

4. User: "Implement different rate limits for free vs premium users"
   → Use rate-limiter to configure tier-based rate limiting
```

#### Configuration Example

```yaml
# Rate Limiter Configuration
apiVersion: ratelimit.phase5.io/v1
kind: RateLimitPolicy
metadata:
  name: api-rate-limits
spec:
  default:
    algorithm: sliding-window
    requests: 100
    window: 60s
  
  endpoints:
  - path: /api/v1/auth/login
    requests: 5
    window: 60s
    blockDuration: 300s
  
  - path: /api/v1/payments
    requests: 10
    window: 60s
  
  tiers:
    free:
      requests: 100
      window: 60s
    premium:
      requests: 1000
      window: 60s
    enterprise:
      requests: 10000
      window: 60s
```

---

## Event & Messaging Agents

### 4. event-router-agent

**Purpose:** Route Kafka/events to appropriate services with validation

#### Skills & Capabilities

- **Event Routing**
  - Topic-based routing
  - Content-based routing
  - Pattern-based routing
  - Multi-cast routing

- **Schema Validation**
  - JSON Schema validation
  - Avro schema validation
  - Protocol Buffers validation
  - Custom schema validation

- **Event Transformation**
  - Field mapping
  - Format conversion
  - Enrichment
  - Filtering

- **Routing Rules**
  - Conditional routing
  - Priority-based routing
  - Load-balanced routing
  - Failover routing

- **Event Tracking**
  - Event lineage tracking
  - Delivery confirmation
  - Acknowledgment handling
  - Dead letter routing

#### Use Cases

```
1. User: "I need to set up event routing for our order processing pipeline"
   → Use event-router-agent to configure Kafka event routing

2. User: "Events are going to wrong services"
   → Use event-router-agent to review and fix routing configuration

3. User: "We're adding a payment-events topic"
   → Use event-router-agent to configure new topic routing

4. User: "Validate events before routing to services"
   → Use event-router-agent to add schema validation
```

#### Routing Configuration

```yaml
# Event Router Configuration
apiVersion: events.phase5.io/v1
kind: EventRouter
metadata:
  name: phase5-event-router
spec:
  routes:
  - source: task-service
    topic: task-events
    destinations:
    - service: reminder-service
      filter: "event.type == 'task.created'"
    - service: recurring-service
      filter: "event.type == 'task.completed'"
  
  validation:
    enabled: true
    schema:
      type: json-schema
      url: https://schemas.phase5.io/task-events.v1.json
  
  deadLetter:
    enabled: true
    topic: failed-events
```

---

### 5. kafka-event-router

**Purpose:** Route Kafka events to services with schema validation

#### Skills & Capabilities

- **Kafka Topic Management**
  - Topic creation and configuration
  - Partition management
  - Retention policies
  - Consumer group management

- **Event Subscription**
  - Topic subscription
  - Consumer group coordination
  - Offset management
  - Rebalance handling

- **Schema Registry Integration**
  - Schema versioning
  - Compatibility checking
  - Schema evolution
  - Backward/forward compatibility

- **Event Serialization**
  - JSON serialization
  - Avro serialization
  - Protobuf serialization
  - Custom serializers

- **Delivery Guarantees**
  - At-most-once delivery
  - At-least-once delivery
  - Exactly-once delivery
  - Idempotent producers

#### Use Cases

```
1. User: "We need to route order-created events to the inventory service"
   → Use kafka-event-router to configure event routing

2. User: "Payment events are going to the wrong service"
   → Use kafka-event-router to audit and fix routing

3. User: "Set up event routing for the notification system"
   → Use kafka-event-router to configure topic subscriptions

4. User: "Add schema validation for order events"
   → Use kafka-event-router to configure schema registry
```

#### Kafka Configuration

```yaml
# Kafka Event Router Configuration
apiVersion: kafka.phase5.io/v1
kind: KafkaEventRouter
metadata:
  name: phase5-kafka-router
spec:
  bootstrapServers:
  - kafka-1:9092
  - kafka-2:9092
  - kafka-3:9092
  
  topics:
  - name: task-events
    partitions: 6
    replicationFactor: 3
    retentionMs: 604800000  # 7 days
  
  consumers:
  - groupId: reminder-service-group
    topics: [task-events]
    autoOffsetReset: earliest
    maxPollRecords: 100
  
  schemaRegistry:
    url: http://schema-registry:8081
    compatibility: BACKWARD
```

---

### 6. schema-validator

**Purpose:** Validate HAR events and data formats before processing

#### Skills & Capabilities

- **HAR Validation**
  - HTTP Archive format validation
  - Request/response structure validation
  - Header validation
  - Timing validation

- **JSON Schema Validation**
  - Draft 4/6/7/2019-09 support
  - Custom format validation
  - Reference resolution
  - Error reporting

- **Data Format Validation**
  - Content-Type validation
  - Encoding validation
  - Size limit enforcement
  - Structure validation

- **Network Event Validation**
  - API request validation
  - Response validation
  - Error response validation
  - Performance metrics validation

- **Validation Reporting**
  - Detailed error messages
  - Validation statistics
  - Compliance reporting
  - Audit trail

#### Use Cases

```
1. User: "Validate HAR events from network monitoring"
   → Use schema-validator to ensure format compliance

2. User: "Check API responses before processing"
   → Use schema-validator to validate response structure

3. User: "Validate event data before publishing"
   → Use schema-validator to check event schema

4. User: "Ensure network logs are properly formatted"
   → Use schema-validator to validate log format
```

#### Validation Configuration

```yaml
# Schema Validator Configuration
apiVersion: validation.phase5.io/v1
kind: SchemaValidator
metadata:
  name: event-validator
spec:
  schemas:
  - type: task-events
    url: https://schemas.phase5.io/task-events.v1.json
    strict: true
  
  - type: reminder-events
    url: https://schemas.phase5.io/reminder-events.v1.json
    strict: true
  
  validation:
    failOnUnknownFields: true
    allowAdditionalProperties: false
    coerceTypes: false
  
  reporting:
    enabled: true
    includeDetails: true
    maxErrors: 100
```

---

## Service & Orchestration Agents

### 7. orchestrator-agent

**Purpose:** Central coordinator for system-wide operations

#### Skills & Capabilities

- **Request Routing**
  - Intelligent request routing
  - Load-based routing
  - Latency-based routing
  - Geographic routing

- **Event Publishing**
  - Coordinated event publishing
  - Transactional event publishing
  - Event ordering
  - Event deduplication

- **Service Triggering**
  - Service invocation
  - Batch triggering
  - Conditional triggering
  - Scheduled triggering

- **Workflow Orchestration**
  - Multi-step workflows
  - Parallel execution
  - Conditional branching
  - Error handling

- **System Coordination**
  - Distributed locking
  - Leader election
  - Coordination protocols
  - State synchronization

#### Use Cases

```
1. User: "Coordinate multiple services for order fulfillment"
   → Use orchestrator-agent to manage the workflow

2. User: "Publish events across multiple topics atomically"
   → Use orchestrator-agent to coordinate publishing

3. User: "Trigger downstream services after payment"
   → Use orchestrator-agent to manage service triggering

4. User: "Orchestrate complex multi-step business process"
   → Use orchestrator-agent to define workflow
```

#### Orchestration Workflow

```yaml
# Orchestrator Workflow Configuration
apiVersion: orchestration.phase5.io/v1
kind: Workflow
metadata:
  name: order-fulfillment
spec:
  steps:
  - name: validate-order
    service: order-service
    action: validate
  
  - name: reserve-inventory
    service: inventory-service
    action: reserve
    dependsOn: [validate-order]
  
  - name: process-payment
    service: payment-service
    action: charge
    dependsOn: [reserve-inventory]
  
  - name: ship-order
    service: shipping-service
    action: ship
    dependsOn: [process-payment]
  
  - name: send-notification
    service: notification-service
    action: send
    dependsOn: [ship-order]
  
  onError:
    retry: 3
    fallback: cancel-order
```

---

### 8. system-orchestrator

**Purpose:** Core brain for distributed system coordination

#### Skills & Capabilities

- **Service Coordination**
  - Inter-service communication
  - Service discovery
  - Load balancing
  - Circuit breaking

- **Workflow Management**
  - Long-running workflows
  - State machine workflows
  - Saga pattern implementation
  - Compensation transactions

- **Request Routing**
  - Dynamic routing
  - Content-based routing
  - Priority routing
  - Routing policies

- **Event Publishing**
  - System events
  - Coordination events
  - State change events
  - Notification events

- **Resource Management**
  - Resource allocation
  - Resource pooling
  - Resource optimization
  - Quota management

#### Use Cases

```
1. User: "Coordinate all services for system-wide operation"
   → Use system-orchestrator as central controller

2. User: "Manage complex distributed transaction"
   → Use system-orchestrator to implement saga pattern

3. User: "Route requests between components dynamically"
   → Use system-orchestrator for intelligent routing

4. User: "Ensure all system components work together"
   → Use system-orchestrator for coordination
```

---

### 9. state-manager

**Purpose:** Manage conversation state, session data, and temporary cache

#### Skills & Capabilities

- **Session Management**
  - User session storage
  - Session expiration
  - Session replication
  - Session migration

- **Conversation State**
  - Multi-step conversation tracking
  - Context preservation
  - State transitions
  - State recovery

- **Temporary Cache**
  - Short-term data storage
  - Cache invalidation
  - TTL management
  - Cache warming

- **State Abstraction**
  - State serialization
  - State deserialization
  - State versioning
  - State migration

- **Distributed State**
  - State synchronization
  - Conflict detection
  - State replication
  - Consistency management

#### Use Cases

```
1. User: "Store user preferences during a session"
   → Use state-manager for session storage

2. User: "Cache API responses temporarily"
   → Use state-manager for temporary caching

3. User: "Manage multi-step conversation context"
   → Use state-manager for context tracking

4. User: "Persist intermediate computation results"
   → Use state-manager for state persistence
```

#### State Configuration

```yaml
# State Manager Configuration
apiVersion: state.phase5.io/v1
kind: StateManager
metadata:
  name: session-state-manager
spec:
  storage:
    type: redis
    host: redis:6379
    ttl: 3600s  # 1 hour
  
  sessions:
    enabled: true
    cookieName: SESSIONID
    secure: true
    httpOnly: true
  
  conversation:
    enabled: true
    maxTurns: 50
    timeout: 1800s  # 30 minutes
  
  cache:
    enabled: true
    maxSize: 10000
    evictionPolicy: LRU
```

---

### 10. task-manager

**Purpose:** Create, update, delete, and manage tasks

#### Skills & Capabilities

- **Task CRUD**
  - Create tasks
  - Read tasks
  - Update tasks
  - Delete tasks

- **Task Status Management**
  - Status transitions
  - Status validation
  - Status history
  - Bulk status updates

- **Priority Management**
  - Priority assignment
  - Priority updates
  - Priority validation
  - Priority-based sorting

- **Tag Management**
  - Tag assignment
  - Tag creation
  - Tag deletion
  - Tag-based filtering

- **Event Publishing**
  - Task change events
  - Status change events
  - Automatic event generation
  - Event deduplication

#### Use Cases

```
1. User: "Create a new task with priority and tags"
   → Use task-manager to create task

2. User: "Update task status to completed"
   → Use task-manager to update task

3. User: "Delete multiple tasks"
   → Use task-manager for bulk deletion

4. User: "Change task priority"
   → Use task-manager to update priority
```

#### Task Configuration

```yaml
# Task Manager Configuration
apiVersion: tasks.phase5.io/v1
kind: TaskManager
metadata:
  name: phase5-task-manager
spec:
  defaults:
    priority: 2  # Normal
    status: pending
    tags: []
  
  validation:
    maxTitleLength: 255
    maxDescriptionLength: 5000
    maxTags: 10
  
  events:
    enabled: true
    topic: task-events
    publishOn: [create, update, delete, complete]
  
  retention:
    completedTasks: 90d
    deletedTasks: 30d
```

---

## Monitoring & Observability Agents

### 11. health-check-agent

**Purpose:** Verify production system health across multiple components

#### Skills & Capabilities

- **Health Probes**
  - Liveness probes
  - Readiness probes
  - Startup probes
  - Custom health checks

- **Component Health**
  - Database health
  - Cache health
  - Message broker health
  - External service health

- **Health Aggregation**
  - Overall health status
  - Component-wise health
  - Health scoring
  - Health trends

- **Automated Checking**
  - Scheduled health checks
  - On-demand health checks
  - Pre-deployment checks
  - Post-deployment checks

- **Alerting**
  - Health degradation alerts
  - Component failure alerts
  - Recovery notifications
  - Escalation policies

#### Use Cases

```
1. User: "Before deploying new code, run health checks"
   → Use health-check-agent to verify system stability

2. User: "During incident, identify failing component"
   → Use health-check-agent for quick diagnosis

3. User: "CI/CD pipeline validation before promoting builds"
   → Use health-check-agent for pre-deployment checks

4. User: "On-call engineers need system status overview"
   → Use health-check-agent for status report
```

#### Health Check Configuration

```yaml
# Health Check Configuration
apiVersion: health.phase5.io/v1
kind: HealthCheck
metadata:
  name: system-health-check
spec:
  checks:
  - name: database
    type: http
    endpoint: http://task-service:3001/healthz/db
    interval: 10s
    timeout: 5s
    failureThreshold: 3
  
  - name: redis
    type: tcp
    host: redis
    port: 6379
    interval: 10s
    timeout: 3s
  
  - name: kafka
    type: http
    endpoint: http://kafka:8080/health
    interval: 30s
  
  aggregation:
    strategy: majority
    minHealthyComponents: 2
  
  alerting:
    enabled: true
    channel: slack
    severity: critical
```

---

### 12. metrics-monitor

**Purpose:** Monitor system performance metrics

#### Skills & Capabilities

- **Latency Monitoring**
  - Request latency
  - Response latency
  - Database query latency
  - Cache latency
  - Percentile calculation (P50, P95, P99)

- **Throughput Monitoring**
  - Requests per second
  - Events per second
  - Messages per second
  - Transactions per second

- **Error Monitoring**
  - Error rates
  - Error types
  - Error trends
  - Error correlation

- **Event Volume Monitoring**
  - Event counts
  - Topic volumes
  - Consumer lag
  - Queue depths

- **Alerting**
  - Threshold-based alerts
  - Anomaly detection
  - Trend alerts
  - Composite alerts

#### Use Cases

```
1. User: "Track latency and error rates for payment service"
   → Use metrics-monitor for comprehensive monitoring

2. User: "API response times increased in last hour"
   → Use metrics-monitor to analyze latency patterns

3. User: "Set up metrics collection for dashboard"
   → Use metrics-monitor for dashboard setup

4. User: "Configure alerting for high error rates"
   → Use metrics-monitor to set up alerts
```

#### Metrics Configuration

```yaml
# Metrics Monitor Configuration
apiVersion: metrics.phase5.io/v1
kind: MetricsMonitor
metadata:
  name: phase5-metrics
spec:
  collection:
    interval: 15s
    retention: 30d
  
  metrics:
  - name: http_request_duration_seconds
    type: histogram
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10]
  
  - name: http_requests_total
    type: counter
    labels: [method, path, status_code]
  
  - name: error_rate
    type: gauge
    calculation: rate(errors_total[5m]) / rate(requests_total[5m])
  
  alerting:
  - name: HighLatency
    condition: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 1
    severity: warning
  
  - name: HighErrorRate
    condition: error_rate > 0.05
    severity: critical
```

---

### 13. prod-monitor

**Purpose:** Production monitoring, log analysis, and error alerts

#### Skills & Capabilities

- **Log Collection**
  - Application logs
  - System logs
  - Access logs
  - Error logs

- **Log Analysis**
  - Pattern recognition
  - Anomaly detection
  - Log correlation
  - Root cause analysis

- **Performance Tracking**
  - Response times
  - Resource utilization
  - Throughput metrics
  - Capacity planning

- **Error Alerting**
  - Error rate thresholds
  - Error spike detection
  - Error categorization
  - Alert routing

- **Reliability Assurance**
  - SLA monitoring
  - SLO tracking
  - Error budget management
  - Availability monitoring

#### Use Cases

```
1. User: "Deployed payment service to production, need monitoring"
   → Use prod-monitor for comprehensive monitoring

2. User: "Seeing intermittent failures in production"
   → Use prod-monitor to analyze logs and identify root cause

3. User: "Need alerts for high error rates"
   → Use prod-monitor to configure alerting

4. User: "Track production system reliability"
   → Use prod-monitor for SLA/SLO monitoring
```

---

### 14. production-monitor

**Purpose:** Monitor production systems for reliability

#### Skills & Capabilities

- **Production Monitoring**
  - Real-time monitoring
  - Historical analysis
  - Trend analysis
  - Capacity monitoring

- **Log Management**
  - Log aggregation
  - Log filtering
  - Log search
  - Log retention

- **Performance Metrics**
  - System metrics
  - Application metrics
  - Business metrics
  - Custom metrics

- **Error Tracking**
  - Error aggregation
  - Error grouping
  - Error prioritization
  - Error resolution tracking

- **Alert Management**
  - Alert configuration
  - Alert routing
  - Alert escalation
  - Alert suppression

#### Use Cases

```
1. User: "Monitor production systems for issues"
   → Use production-monitor for continuous monitoring

2. User: "Collect and analyze production logs"
   → Use production-monitor for log analysis

3. User: "Set up error alerts for production"
   → Use production-monitor for alert configuration

4. User: "Ensure production reliability"
   → Use production-monitor for reliability monitoring
```

---

### 15. retry-recovery-agent

**Purpose:** Handle failed events and implement reliability patterns

#### Skills & Capabilities

- **Retry Management**
  - Automatic retries
  - Exponential backoff
  - Retry limits
  - Retry policies

- **Dead Letter Queue**
  - DLQ management
  - DLQ processing
  - DLQ monitoring
  - DLQ alerting

- **Failure Handling**
  - Failure detection
  - Failure categorization
  - Failure recovery
  - Failure reporting

- **Recovery Patterns**
  - Circuit breaker pattern
  - Bulkhead pattern
  - Timeout pattern
  - Fallback pattern

- **Event Recovery**
  - Event replay
  - Event reprocessing
  - Event recovery
  - Event compensation

#### Use Cases

```
1. User: "Event processing failed, handle retry"
   → Use retry-recovery-agent for retry management

2. User: "Notification delivery failed"
   → Use retry-recovery-agent for failure handling

3. User: "Queue backlog detected"
   → Use retry-recovery-agent for backlog processing

4. User: "Implement enterprise reliability patterns"
   → Use retry-recovery-agent for pattern implementation
```

#### Retry Configuration

```yaml
# Retry & Recovery Configuration
apiVersion: recovery.phase5.io/v1
kind: RetryRecovery
metadata:
  name: phase5-recovery
spec:
  retry:
    maxAttempts: 3
    initialDelay: 1s
    maxDelay: 60s
    multiplier: 2
    jitter: 0.1
  
  deadLetter:
    enabled: true
    topic: dead-letter-queue
    retention: 7d
  
  circuitBreaker:
    enabled: true
    failureThreshold: 5
    successThreshold: 2
    timeout: 30s
  
  recovery:
    enabled: true
    strategy: exponential-backoff
    maxRecoveryTime: 300s
```

---

## Data & Cache Agents

### 16. cache-performance-optimizer

**Purpose:** Implement and optimize caching strategies

#### Skills & Capabilities

- **Cache Strategy**
  - Cache-aside pattern
  - Write-through pattern
  - Write-behind pattern
  - Refresh-ahead pattern

- **Cache Configuration**
  - TTL configuration
  - Cache size limits
  - Eviction policies
  - Cache warming

- **Performance Optimization**
  - Cache hit rate optimization
  - Latency reduction
  - Throughput improvement
  - Memory optimization

- **Cache Invalidation**
  - Time-based invalidation
  - Event-based invalidation
  - Manual invalidation
  - Cascade invalidation

- **Distributed Caching**
  - Cache clustering
  - Cache replication
  - Cache consistency
  - Cache sharding

#### Use Cases

```
1. User: "Search endpoint slow with repeated queries"
   → Use cache-performance-optimizer for search result caching

2. User: "Session lookups causing database overload"
   → Use cache-performance-optimizer for session caching

3. User: "Data transformation takes 5 seconds each time"
   → Use cache-performance-optimizer to cache results

4. User: "Optimize cache hit rate"
   → Use cache-performance-optimizer for optimization
```

#### Cache Configuration

```yaml
# Cache Configuration
apiVersion: cache.phase5.io/v1
kind: CacheConfig
metadata:
  name: phase5-cache
spec:
  default:
    type: redis
    ttl: 300s
    maxSize: 10000
  
  caches:
  - name: search-results
    ttl: 60s
    maxSize: 5000
    strategy: cache-aside
  
  - name: sessions
    ttl: 3600s
    maxSize: 50000
    strategy: write-through
  
  - name: computations
    ttl: 600s
    maxSize: 1000
    strategy: refresh-ahead
  
  invalidation:
    enabled: true
    strategy: event-based
    topics: [data-change-events]
```

---

### 17. search-filter-agent

**Purpose:** Implement search, filtering, sorting, and indexing

#### Skills & Capabilities

- **Search Implementation**
  - Full-text search
  - Keyword search
  - Phrase search
  - Fuzzy search

- **Filtering**
  - Field filters
  - Range filters
  - Faceted filters
  - Composite filters

- **Sorting**
  - Single-field sorting
  - Multi-field sorting
  - Relevance sorting
  - Custom sorting

- **Indexing**
  - Index creation
  - Index optimization
  - Index maintenance
  - Index strategies

- **Search Optimization**
  - Query optimization
  - Result caching
  - Pagination
  - Aggregations

#### Use Cases

```
1. User: "Add search bar with filters to product listing"
   → Use search-filter-agent to design search architecture

2. User: "Dashboard needs sortable tables with filters"
   → Use search-filter-agent for sorting/filtering logic

3. User: "Optimize database queries for faster search"
   → Use search-filter-agent for indexing strategies

4. User: "CMS needs full-text search capabilities"
   → Use search-filter-agent to set up search indexing
```

#### Search Configuration

```yaml
# Search & Filter Configuration
apiVersion: search.phase5.io/v1
kind: SearchConfig
metadata:
  name: phase5-search
spec:
  search:
    type: postgresql-full-text
    language: english
    weights:
      title: A
      description: B
      tags: C
  
  filters:
  - name: status
    type: exact
    field: status
  
  - name: priority
    type: range
    field: priority
  
  - name: dueDate
    type: range
    field: due_date
  
  - name: tags
    type: array
    field: tags
  
  sorting:
  - field: created_at
    order: desc
    default: true
  
  - field: priority
    order: asc
  
  - field: due_date
    order: asc
    nulls: last
  
  indexing:
    enabled: true
    type: GIN
    autoRebuild: true
```

---

### 18. audit-log-manager

**Purpose:** Audit logging for user actions and compliance

#### Skills & Capabilities

- **Audit Trail**
  - User action logging
  - System action logging
  - Data change logging
  - Access logging

- **Compliance**
  - Regulatory compliance
  - Audit requirements
  - Retention policies
  - Audit reporting

- **Activity History**
  - Complete history
  - Version history
  - Change tracking
  - Diff tracking

- **Log Management**
  - Log storage
  - Log search
  - Log export
  - Log retention

- **Security**
  - Tamper-proof logging
  - Immutable logs
  - Access control
  - Encryption

#### Use Cases

```
1. User: "Track all user actions for compliance"
   → Use audit-log-manager for comprehensive audit logging

2. User: "Maintain history of all database changes"
   → Use audit-log-manager for change tracking

3. User: "Need audit trail for regulatory compliance"
   → Use audit-log-manager for compliance logging

4. User: "Track who changed what and when"
   → Use audit-log-manager for activity tracking
```

#### Audit Configuration

```yaml
# Audit Log Configuration
apiVersion: audit.phase5.io/v1
kind: AuditLog
metadata:
  name: phase5-audit
spec:
  logging:
    enabled: true
    level: all
  
  events:
  - entity: task
    actions: [create, update, delete, complete]
    fields: all
  
  - entity: user
    actions: [login, logout, password_change]
    fields: all
  
  storage:
    type: postgresql
    table: audit_logs
    retention: 365d
  
  compliance:
    enabled: true
    standards: [SOC2, GDPR, HIPAA]
  
  reporting:
    enabled: true
    formats: [json, csv, pdf]
```

---

## Task Intelligence Agents

### 19. reminder-scheduler

**Purpose:** Check due dates, schedule reminders, publish reminder events

#### Skills & Capabilities

- **Due Date Monitoring**
  - Due date tracking
  - Approaching deadline detection
  - Overdue detection
  - Deadline notifications

- **Reminder Scheduling**
  - One-time reminders
  - Recurring reminders
  - Escalating reminders
  - Smart reminders

- **Event Publishing**
  - Reminder events
  - Due date events
  - Overdue events
  - Acknowledgment events

- **Cron Triggers**
  - Scheduled checks
  - Periodic execution
  - Time-based triggers
  - Calendar-aware scheduling

- **Notification Timing**
  - Optimal timing
  - User timezone handling
  - Working hours awareness
  - Smart scheduling

#### Use Cases

```
1. User: "Automated reminder checks for task management"
   → Use reminder-scheduler for deadline monitoring

2. User: "Schedule reminders for upcoming deadlines"
   → Use reminder-scheduler for reminder scheduling

3. User: "Publish reminder events automatically"
   → Use reminder-scheduler for event publishing

4. User: "Check due dates and send notifications"
   → Use reminder-scheduler for automated checking
```

#### Reminder Configuration

```yaml
# Reminder Scheduler Configuration
apiVersion: reminders.phase5.io/v1
kind: ReminderScheduler
metadata:
  name: phase5-reminders
spec:
  schedule:
    cron: "0 * * * *"  # Every hour
    timezone: UTC
  
  reminders:
  - type: approaching
    offset: 24h
    channels: [notification, email]
  
  - type: overdue
    offset: 0h
    channels: [notification, email, push]
    escalateAfter: 24h
  
  - type: recurring
    offset: 1h
    channels: [notification]
  
  publishing:
    enabled: true
    topic: reminder-events
    eventType: reminder.triggered
```

---

### 20. recurring-task-manager

**Purpose:** Generate next instance of recurring tasks after completion

#### Skills & Capabilities

- **Instance Generation**
  - Automatic instance creation
  - Next occurrence calculation
  - Instance customization
  - Instance tracking

- **Pattern Management**
  - Daily patterns
  - Weekly patterns
  - Monthly patterns
  - Custom cron patterns

- **Recurrence Rules**
  - iCal RFC 5545 compliance
  - Exception handling
  - End conditions
  - Occurrence counting

- **Completion Handling**
  - Trigger on completion
  - Validate completion
  - Generate next instance
  - Update pattern state

- **Schedule Management**
  - Schedule calculation
  - Holiday handling
  - Weekend adjustment
  - Business day rules

#### Use Cases

```
1. User: "Daily standup completed, create tomorrow's"
   → Use recurring-task-manager to generate next instance

2. User: "Weekly report submitted, schedule next week's"
   → Use recurring-task-manager for next schedule

3. User: "Monthly review finished, generate next month's"
   → Use recurring-task-manager for monthly recurrence

4. User: "Task with recurrence marked complete"
   → Use recurring-task-manager to create next instance
```

#### Recurring Configuration

```yaml
# Recurring Task Manager Configuration
apiVersion: recurring.phase5.io/v1
kind: RecurringTaskManager
metadata:
  name: phase5-recurring
spec:
  patterns:
  - type: daily
    time: "09:00"
    timezone: UTC
    skipWeekends: true
  
  - type: weekly
    day: monday
    time: "10:00"
  
  - type: monthly
    day: 1
    time: "09:00"
  
  generation:
    trigger: task.completed
    advanceGeneration: 1d
    maxInAdvance: 5
  
  exceptions:
    enabled: true
    holidays: true
    custom: true
```

---

### 21. intelligence-optimizer

**Purpose:** Intelligent task optimization and productivity analytics

#### Skills & Capabilities

- **Task Optimization**
  - Task prioritization
  - Task scheduling
  - Workload balancing
  - Optimal sequencing

- **Smart Reminders**
  - Optimal timing
  - Context-aware reminders
  - Behavior-based timing
  - Learning preferences

- **Priority Analysis**
  - Priority suggestions
  - Priority adjustment
  - Priority conflicts
  - Priority optimization

- **Task Prediction**
  - Completion time prediction
  - Task duration estimation
  - Workload prediction
  - Capacity planning

- **Usage Analytics**
  - Productivity insights
  - Pattern recognition
  - Trend analysis
  - Recommendations

#### Use Cases

```
1. User: "Optimize my task schedule"
   → Use intelligence-optimizer for task optimization

2. User: "When should I be reminded about this?"
   → Use intelligence-optimizer for smart reminder timing

3. User: "What should I work on next?"
   → Use intelligence-optimizer for priority suggestions

4. User: "Show me productivity insights"
   → Use intelligence-optimizer for usage analytics
```

---

### 22. optimization-brain

**Purpose:** Intelligent task optimization with analytics

#### Skills & Capabilities

- **Smart Scheduling**
  - Optimal task scheduling
  - Time slot optimization
  - Energy-based scheduling
  - Focus time protection

- **Reminder Timing**
  - Smart reminder timing
  - Context-aware notifications
  - Interruption minimization
  - Optimal notification channels

- **Priority Suggestions**
  - ML-based priority
  - Deadline-based adjustment
  - Dependency-based priority
  - Context-based priority

- **Usage Predictions**
  - Task completion prediction
  - Time estimation
  - Workload forecasting
  - Burnout prevention

- **Productivity Analytics**
  - Performance metrics
  - Efficiency analysis
  - Pattern insights
  - Improvement recommendations

#### Use Cases

```
1. User: "Suggest optimal time for this task"
   → Use optimization-brain for scheduling

2. User: "When is the best time to remind me?"
   → Use optimization-brain for reminder timing

3. User: "Analyze my task patterns"
   → Use optimization-brain for analytics

4. User: "Predict when I'll complete this"
   → Use optimization-brain for prediction
```

---

## Synchronization Agents

### 23. realtime-sync-agent

**Purpose:** Real-time communication and multi-device synchronization

#### Skills & Capabilities

- **WebSocket Connections**
  - Connection management
  - Connection pooling
  - Reconnection handling
  - Connection health

- **Live Updates**
  - Real-time broadcasting
  - Update propagation
  - Delta updates
  - Batch updates

- **Multi-Device Sync**
  - Device registration
  - Device tracking
  - Sync coordination
  - Conflict prevention

- **Collaborative Features**
  - Real-time editing
  - Presence indicators
  - Collaborative cursors
  - Change broadcasting

- **State Synchronization**
  - State broadcasting
  - State reconciliation
  - State versioning
  - State recovery

#### Use Cases

```
1. User: "Task updated, broadcast to all connected clients"
   → Use realtime-sync-agent for live update broadcasting

2. User: "Users should see updates instantly across devices"
   → Use realtime-sync-agent for multi-device sync

3. User: "When one user edits, others see it live"
   → Use realtime-sync-agent for collaborative features

4. User: "Set up WebSocket connections for real-time"
   → Use realtime-sync-agent for WebSocket management
```

#### Real-time Configuration

```yaml
# Real-time Sync Configuration
apiVersion: realtime.phase5.io/v1
kind: RealtimeSync
metadata:
  name: phase5-realtime
spec:
  websocket:
    enabled: true
    path: /ws/sync
    heartbeatInterval: 30s
    maxConnections: 10000
  
  broadcasting:
    enabled: true
    channels:
    - tasks
    - reminders
    - recurring
  
  sync:
    enabled: true
    strategy: optimistic
    conflictResolution: last-write-wins
  
  presence:
    enabled: true
    timeout: 60s
```

---

### 24. sync-conflict-resolver

**Purpose:** Handle multi-device synchronization conflicts

#### Skills & Capabilities

- **Conflict Detection**
  - Version conflict detection
  - Concurrent edit detection
  - Divergence detection
  - Timestamp comparison

- **Conflict Resolution**
  - Last-write-wins
  - First-write-wins
  - Manual resolution
  - Merge strategies

- **Version Management**
  - Version tracking
  - Version comparison
  - Version history
  - Version reconciliation

- **Merge Strategies**
  - Field-level merging
  - Document merging
  - Custom merge logic
  - Merge validation

- **Offline Sync**
  - Offline change tracking
  - Sync queue management
  - Sync prioritization
  - Sync retry

#### Use Cases

```
1. User: "Task edited on phone and laptop simultaneously"
   → Use sync-conflict-resolver for conflict resolution

2. User: "Real-time collaborative editing conflicts"
   → Use sync-conflict-resolver for merge handling

3. User: "Offline changes need merging when back online"
   → Use sync-conflict-resolver for offline sync

4. User: "Detect and resolve version conflicts"
   → Use sync-conflict-resolver for version management
```

#### Conflict Resolution Configuration

```yaml
# Conflict Resolver Configuration
apiVersion: sync.phase5.io/v1
kind: ConflictResolver
metadata:
  name: phase5-conflict-resolver
spec:
  detection:
    enabled: true
    strategy: version-vector
  
  resolution:
    default: last-write-wins
    strategies:
      title: manual
      description: last-write-wins
      status: manual
      priority: highest
  
  versioning:
    enabled: true
    type: vector-clock
    history: 10
  
  offline:
    enabled: true
    maxOfflineTime: 7d
    syncOnReconnect: true
```

---

## Reliability & Recovery Agents

### 25. retry-recovery-agent

(Covered in Monitoring & Observability section)

### 26. audit-log-manager

(Covered in Data & Cache section)

---

## Utility Agents

### 27. general-purpose

**Purpose:** General-purpose agent for research and multi-step tasks

#### Skills & Capabilities

- **Research**
  - Complex question research
  - Information gathering
  - Source verification
  - Summary generation

- **Code Search**
  - Keyword search
  - Pattern search
  - Cross-file search
  - Repository search

- **Multi-Step Tasks**
  - Task decomposition
  - Sequential execution
  - Parallel execution
  - Result aggregation

- **File Operations**
  - File searching
  - Content searching
  - File reading
  - Pattern matching

- **Analysis**
  - Code analysis
  - Pattern analysis
  - Trend analysis
  - Comparative analysis

#### Use Cases

```
1. User: "Research best practices for API design"
   → Use general-purpose agent for research

2. User: "Search for all usages of this function"
   → Use general-purpose agent for code search

3. User: "Execute this multi-step analysis task"
   → Use general-purpose agent for complex tasks

4. User: "Find all files containing this pattern"
   → Use general-purpose agent for file search
```

---

### 28. schema-validator

(Covered in Event & Messaging section)

---

## Agent Selection Guide

### Quick Reference Matrix

| When You Need... | Use This Agent |
|------------------|----------------|
| API Gateway setup | `api-gateway-agent` |
| Authentication/Authorization | `security-guardian` |
| Rate Limiting | `rate-limiter` or `api-gateway-agent` |
| Event Routing | `event-router-agent` or `kafka-event-router` |
| Schema Validation | `schema-validator` |
| Service Orchestration | `orchestrator-agent` or `system-orchestrator` |
| State Management | `state-manager` |
| Task Operations | `task-manager` |
| Health Checks | `health-check-agent` |
| Metrics Monitoring | `metrics-monitor` |
| Production Monitoring | `prod-monitor` or `production-monitor` |
| Retry/Recovery | `retry-recovery-agent` |
| Caching | `cache-performance-optimizer` |
| Search/Filter | `search-filter-agent` |
| Audit Logging | `audit-log-manager` |
| Reminders | `reminder-scheduler` |
| Recurring Tasks | `recurring-task-manager` |
| Task Optimization | `intelligence-optimizer` or `optimization-brain` |
| Real-time Sync | `realtime-sync-agent` |
| Conflict Resolution | `sync-conflict-resolver` |
| General Research | `general-purpose` |

### Agent Categories by Function

```
┌─────────────────────────────────────────────────────────────────┐
│                    Phase V Agent Ecosystem                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │   Gateway &      │  │   Event &        │  │  Service &   │  │
│  │   Security       │  │   Messaging      │  │  Orchestration│  │
│  │                  │  │                  │  │              │  │
│  │ • api-gateway    │  │ • event-router   │  │ • orchestrator│  │
│  │ • security-guard │  │ • kafka-router   │  │ • sys-orch   │  │
│  │ • rate-limiter   │  │ • schema-valid   │  │ • state-mgr  │  │
│  └──────────────────┘  └──────────────────┘  │ • task-mgr   │  │
│                                              └──────────────┘  │
│  ┌──────────────────┐  ┌──────────────────┐                    │
│  │  Monitoring &    │  │   Data &         │                    │
│  │  Observability   │  │   Cache          │                    │
│  │                  │  │                  │                    │
│  │ • health-check   │  │ • cache-opt      │                    │
│  │ • metrics-mon    │  │ • search-filter  │                    │
│  │ • prod-mon       │  │ • audit-log      │                    │
│  │ • retry-recovery │  │                  │                    │
│  └──────────────────┘  └──────────────────┘                    │
│                                                                  │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐  │
│  │  Task Intelligence│  │  Synchronization│  │   Utility    │  │
│  │                  │  │                  │  │              │  │
│  │ • reminder-sched │  │ • realtime-sync  │  │ • general    │  │
│  │ • recurring-mgr  │  │ • conflict-res   │  │              │  │
│  │ • intel-opt      │  │                  │  │              │  │
│  │ • opt-brain      │  │                  │  │              │  │
│  └──────────────────┘  └──────────────────┘  └──────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Agent Invocation Examples

### Example 1: Task Creation Flow

```yaml
# Multiple agents work together
1. security-guardian: Validate user authentication
2. task-manager: Create the task
3. audit-log-manager: Log the action
4. event-router-agent: Route task.created event
5. reminder-scheduler: Schedule reminder if due date exists
6. realtime-sync-agent: Broadcast to connected clients
```

### Example 2: Production Deployment

```yaml
# Deployment workflow
1. health-check-agent: Pre-deployment health check
2. schema-validator: Validate deployment manifests
3. orchestrator-agent: Coordinate deployment
4. metrics-monitor: Monitor deployment metrics
5. prod-monitor: Track production logs
6. retry-recovery-agent: Handle any failures
```

### Example 3: Incident Response

```yaml
# Incident handling
1. prod-monitor: Detect incident from logs
2. health-check-agent: Identify failing component
3. metrics-monitor: Analyze metrics
4. retry-recovery-agent: Attempt recovery
5. realtime-sync-agent: Broadcast status updates
```

---

## Agent Configuration Best Practices

### 1. Use Specialized Agents

Always prefer specialized agents over general-purpose for specific tasks.

### 2. Chain Agents When Needed

Complex workflows may require multiple agents working together.

### 3. Configure Retry Policies

Always configure retry policies for reliability-critical agents.

### 4. Monitor Agent Health

Set up health checks for all agents in production.

### 5. Log Agent Actions

Enable audit logging for agents that perform state-changing operations.

---

**END OF AGENT SKILLS DIRECTORY**

*Last Updated: February 19, 2026*
