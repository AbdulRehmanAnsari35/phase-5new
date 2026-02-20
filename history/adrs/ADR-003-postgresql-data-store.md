# ADR-003: PostgreSQL as Primary Data Store

## Status
Accepted

## Date
2026-02-19

## Context

The Phase V platform requires a reliable, ACID-compliant database for:
- Persistent task storage
- Reminder scheduling data
- Recurring pattern definitions
- Audit logging
- User and metadata management

Requirements:
- Strong consistency for task operations
- Support for complex queries (filtering, sorting, searching)
- JSON support for flexible metadata
- Reliable transactions
- Good performance at scale
- Cloud-managed options available

## Decision

We will use **PostgreSQL 15+** as the primary relational database for all microservices.

### Architecture

Each service owns its database schema:

```
┌─────────────────┐
│  Task Service   │
│                 │
│  ── owns ──> tasks schema
│                - tasks table
│                - task_tags table
│                - task_metadata table
└─────────────────┘

┌─────────────────┐
│ Reminder Service│
│                 │
│  ── owns ──> reminders schema
│                - reminders table
│                - reminder_templates table
└─────────────────┘

┌─────────────────┐
│ Recurring Svc   │
│                 │
│  ── owns ──> recurring schema
│                - patterns table
│                - exceptions table
└─────────────────┘
```

### Database per Service Pattern

While we use a single PostgreSQL instance (especially in development), each service:
- Has its own schema
- Cannot directly access another service's tables
- Communicates with other services only via events or Dapr service invocation

## Schema Design

### Core Tables

```sql
-- Tasks table with full feature support
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    priority INTEGER DEFAULT 0 CHECK (priority >= 0 AND priority <= 3),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    due_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    tags TEXT[],
    metadata JSONB DEFAULT '{}',
    user_id UUID NOT NULL,
    parent_id UUID REFERENCES tasks(id),
    CONSTRAINT valid_dates CHECK (completed_at IS NULL OR completed_at >= created_at)
);

-- Indexes for common queries
CREATE INDEX idx_tasks_user_status ON tasks(user_id, status);
CREATE INDEX idx_tasks_due_date ON tasks(due_date) WHERE status != 'completed';
CREATE INDEX idx_tasks_priority ON tasks(priority DESC, due_date ASC);
CREATE INDEX idx_tasks_tags ON tasks USING GIN(tags);
CREATE INDEX idx_tasks_metadata ON tasks USING GIN(metadata);
```

### JSONB for Flexible Metadata

```sql
-- Example metadata usage
INSERT INTO tasks (title, metadata) VALUES 
('Deploy to production', 
 '{"environment": "production", "deployer": "CI/CD", "rollback_url": "..."}'::jsonb);

-- Query metadata
SELECT * FROM tasks 
WHERE metadata->>'environment' = 'production';
```

## Consequences

### Positive

✅ **ACID Compliance**: Strong consistency and transaction support
✅ **Rich Querying**: Complex joins, filters, aggregations
✅ **JSONB Support**: Flexible schema for metadata
✅ **Array Types**: Native support for tags and lists
✅ **Mature Ecosystem**: Extensive tooling and cloud support
✅ **Dapr Integration**: Native PostgreSQL state store component
✅ **Indexing**: B-tree, GIN, GiST for various query patterns

### Negative

⚠️ **Operational Overhead**: Database management requires expertise
⚠️ **Connection Limits**: Need connection pooling (PgBouncer)
⚠️ **Scaling Complexity**: Horizontal scaling more complex than NoSQL
⚠️ **Single Point of Failure**: Need replication and failover for production

### Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Database downtime | Low | High | Use managed PostgreSQL with HA |
| Connection exhaustion | Medium | High | Implement connection pooling |
| Slow queries | Medium | Medium | Query optimization, proper indexing |
| Data loss | Low | Critical | Regular backups, point-in-time recovery |
| Schema migration issues | Medium | Medium | Use migration tools (Flyway, Liquibase) |

## Implementation Guidelines

### Connection String (via Dapr Secrets)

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

### Service-Side Connection

```javascript
// Each service manages its own database connection
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20, // Maximum pool size
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Use with async/await
async function getTask(taskId) {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'SELECT * FROM tasks WHERE id = $1',
      [taskId]
    );
    return result.rows[0];
  } finally {
    client.release();
  }
}
```

### Migration Strategy

Use a migration tool for schema changes:

```bash
# Example with node-pg-migrate
npx node-pg-migrate create add-completed-at-to-tasks
npx node-pg-migrate up
npx node-pg-migrate down
```

## Production Considerations

### Managed PostgreSQL Options

| Provider | Service | Features |
|----------|---------|----------|
| AWS | RDS PostgreSQL | Multi-AZ, read replicas, automated backups |
| Azure | Azure Database for PostgreSQL | High availability, automatic tuning |
| GCP | Cloud SQL for PostgreSQL | Automated replication, point-in-time recovery |
| Supabase | Supabase Cloud | PostgreSQL with real-time subscriptions |

### Connection Pooling

For production, use PgBouncer or cloud-native connection pooling:

```yaml
# PgBouncer configuration
[databases]
phase5 = host=postgres port=5432 dbname=phase5

[pgbouncer]
pool_mode = transaction
max_client_conn = 1000
default_pool_size = 20
```

### Backup Strategy

```sql
-- Daily automated backups
-- Point-in-time recovery (managed services)
-- Weekly full backup export to cloud storage
```

## Compliance

All services MUST:
1. Use Dapr state store component for database access
2. Define schema migrations in versioned SQL files
3. Never access another service's tables directly
4. Include `created_at` and `updated_at` timestamps
5. Use UUIDs for primary keys (distributed-friendly)
6. Index foreign keys and commonly queried columns
7. Use transactions for multi-statement operations

## Alternatives Considered

| Database | Pros | Cons | Why Not Chosen |
|----------|------|------|----------------|
| MongoDB | Flexible schema, horizontal scaling | No ACID transactions (multi-document) | Need strong consistency |
| MySQL | Familiar, widely used | Less advanced features than PostgreSQL | PostgreSQL more feature-rich |
| SQLite | Simple, embedded | Not suitable for production scale | Development only |
| Cosmos DB | Global distribution, multi-model | Vendor lock-in, eventual consistency | Need strong consistency |

## References

- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Dapr PostgreSQL State Store](https://docs.dapr.io/reference/components-reference/supported-state-stores/setup-postgresql/)
- [PgBouncer](https://www.pgbouncer.org/)

---

*This ADR defines the database strategy for Phase V. All services must comply with the database-per-service pattern.*
