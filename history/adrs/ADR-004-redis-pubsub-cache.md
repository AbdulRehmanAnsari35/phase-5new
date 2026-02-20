# ADR-004: Redis for Pub/Sub and Caching

## Status
Accepted

## Date
2026-02-19

## Context

The Phase V architecture requires:
- A message broker for event-driven communication
- A caching layer for frequently accessed data
- Support for distributed locks
- Session storage for user sessions
- Rate limiting data store

Requirements:
- Low latency (sub-millisecond)
- High throughput
- Pub/Sub capabilities
- Data structures (strings, hashes, lists, sets, sorted sets)
- Persistence options
- Cloud-managed availability

## Decision

We will use **Redis 7+** for:
1. **Pub/Sub Messaging**: Event distribution via Dapr pubsub.redis component
2. **Caching**: Frequently accessed data (task lookups, user sessions)
3. **Rate Limiting**: Request counters for API rate limiting
4. **Distributed Locks**: Coordination between service instances
5. **Leader Election**: For recurring task processing

### Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Redis Instance                      │
├─────────────────────────────────────────────────────┤
│                                                      │
│  Pub/Sub Channels:                                   │
│  ├── task-events                                      │
│  ├── reminder-events                                  │
│  └── recurring-events                                 │
│                                                      │
│  Cache Keys:                                         │
│  ├── cache:task:{id}                                  │
│  ├── cache:user:{id}:tasks                            │
│  └── cache:session:{session_id}                       │
│                                                      │
│  Rate Limiting:                                      │
│  ├── ratelimit:api:{user_id}:{endpoint}               │
│  └── ratelimit:service:{service_id}                   │
│                                                      │
│  Distributed Locks:                                  │
│  ├── lock:recurring-processor                         │
│  └── lock:cleanup-job                                 │
│                                                      │
└─────────────────────────────────────────────────────┘
```

## Implementation

### Dapr Pub/Sub Configuration

```yaml
# components/pubsub.yaml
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
  - name: consumerID
    value: task-service
  - name: enableTLS
    value: "false"
```

### Dapr State Store Configuration

```yaml
# components/state-store.yaml (for caching)
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: state-store
spec:
  type: state.redis
  version: v1
  metadata:
  - name: redisHost
    value: redis:6379
  - name: redisPassword
    secretKeyRef:
      name: redis-secret
      key: password
  - name: actorStateStore
    value: "true"
  - name: maxRetries
    value: "3"
```

### Usage Examples

#### Publishing Events

```javascript
// Via Dapr API
await fetch('http://localhost:3500/v1.0/publish/pubsub/task-events', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'task.created',
    data: { task_id: '123', title: 'New Task' }
  })
});
```

#### Caching Task Data

```javascript
// Get from cache first
async function getTask(taskId) {
  const cacheKey = `task:${taskId}`;
  
  // Try cache
  const cached = await dapr.state.get('state-store', cacheKey);
  if (cached) {
    return cached;
  }
  
  // Fallback to database
  const task = await db.query('SELECT * FROM tasks WHERE id = $1', [taskId]);
  
  // Populate cache with TTL (5 minutes)
  await dapr.state.save('state-store', [
    { key: cacheKey, value: task, metadata: { ttlInSeconds: '300' } }
  ]);
  
  return task;
}
```

#### Rate Limiting

```javascript
// Sliding window rate limiting
async function checkRateLimit(userId, endpoint, limit = 100, window = 60) {
  const key = `ratelimit:${userId}:${endpoint}`;
  const now = Date.now();
  
  // Remove old entries
  await redis.zremrangebyscore(key, 0, now - window * 1000);
  
  // Count current requests
  const count = await redis.zcard(key);
  
  if (count >= limit) {
    return { allowed: false, remaining: 0 };
  }
  
  // Add current request
  await redis.zadd(key, now, `${now}-${Math.random()}`);
  await redis.expire(key, window);
  
  return { allowed: true, remaining: limit - count - 1 };
}
```

#### Distributed Lock (Redlock Pattern)

```javascript
// Leader election for recurring task processor
async function acquireLock(lockName, ttl = 30000) {
  const lockKey = `lock:${lockName}`;
  const lockValue = `${serviceId}-${Date.now()}`;
  
  // Try to acquire lock (NX = only if not exists)
  const acquired = await redis.set(lockKey, lockValue, 'PX', ttl, 'NX');
  
  if (acquired) {
    // Start lock renewal
    setInterval(async () => {
      // Extend lock if we still own it
      const currentValue = await redis.get(lockKey);
      if (currentValue === lockValue) {
        await redis.pexpire(lockKey, ttl);
      }
    }, ttl / 2);
    
    return true;
  }
  
  return false;
}
```

## Consequences

### Positive

✅ **Low Latency**: Sub-millisecond response times
✅ **Rich Data Structures**: Strings, hashes, lists, sets, sorted sets, streams
✅ **Pub/Sub Native**: Built-in publish/subscribe support
✅ **Persistence Options**: RDB snapshots and AOF logs
✅ **Dapr Integration**: First-class Redis support in Dapr
✅ **Cloud Managed**: Available on all major cloud providers
✅ **Simple Operations**: Easy to run and maintain

### Negative

⚠️ **In-Memory Primary**: Data loss risk on restart (mitigated with persistence)
⚠️ **Memory Cost**: More expensive than disk-based storage
⚠️ **Single Threaded**: Can become bottleneck under extreme load
⚠️ **No Complex Queries**: Key-value access only (no SQL-like queries)

### Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Memory exhaustion | Medium | High | Set maxmemory policy; monitor usage |
| Data loss on restart | Low | Medium | Enable AOF persistence; use replicas |
| Single point of failure | Low | High | Use Redis Sentinel or Cluster |
| Hot keys | Medium | Medium | Distribute load; use client-side sharding |
| Cache stampede | Medium | Medium | Use cache-aside with locks; probabilistic early expiration |

## Production Configuration

### Redis Configuration (redis.conf)

```conf
# Memory management
maxmemory 2gb
maxmemory-policy allkeys-lru

# Persistence (AOF for durability)
appendonly yes
appendfsync everysec

# Security
requirepass ${REDIS_PASSWORD}
bind 0.0.0.0
protected-mode yes

# Performance
tcp-keepalive 300
timeout 0
tcp-backlog 511
```

### Managed Redis Options

| Provider | Service | Features |
|----------|---------|----------|
| AWS | ElastiCache for Redis | Multi-AZ, automatic failover, backups |
| Azure | Azure Cache for Redis | High availability, enterprise tier |
| GCP | Memorystore for Redis | Managed service, automatic updates |
| Redis Cloud | Redis Enterprise | Active-active geo-distribution |

### Monitoring Metrics

Monitor these key metrics:

```
# Memory
- used_memory
- used_memory_peak
- maxmemory

# Performance
- ops_per_sec
- latency_percentile_95
- keyspace_hits
- keyspace_misses

# Connections
- connected_clients
- blocked_clients
- rejected_connections

# Persistence
- rdb_last_save_time
- aof_last_rewrite_time_sec
```

## Compliance

All services MUST:
1. Use Dapr Redis components for pub/sub and state
2. Set appropriate TTL for cache entries
3. Handle cache misses gracefully
4. Use distributed locks for coordination
5. Implement circuit breakers for Redis failures
6. Never use Redis as primary data store (only cache/messaging)

## Alternatives Considered

| Technology | Pros | Cons | Why Not Chosen |
|------------|------|------|----------------|
| Apache Kafka | High throughput, durable | Complex, overkill for our needs | Redis simpler for our scale |
| RabbitMQ | Advanced routing, durable | Higher latency than Redis | Need low-latency caching too |
| Memcached | Simple, fast | No persistence, no pub/sub | Need more features |
| Hazelcast | In-memory data grid | Complex, Java-centric | Redis more universal |

## References

- [Redis Documentation](https://redis.io/docs/)
- [Dapr Redis Pub/Sub](https://docs.dapr.io/reference/components-reference/supported-pubsub/setup-redis-pubsub/)
- [Dapr Redis State Store](https://docs.dapr.io/reference/components-reference/supported-state-stores/setup-redis/)
- [Redis Design Patterns](https://redis.io/docs/manual/design-patterns/)

---

*This ADR defines Redis usage for messaging and caching. PostgreSQL remains the source of truth for persistent data.*
