# ADR-002: Event-Driven Architecture with Pub/Sub

## Status
Accepted

## Date
2026-02-19

## Context

The Phase V platform consists of multiple microservices that need to communicate and coordinate:
- Task Service manages task CRUD operations
- Reminder Service sends notifications based on task due dates
- Recurring Service generates new task instances from patterns

Traditional synchronous communication (REST API calls) creates:
- Tight coupling between services
- Cascading failures when one service is down
- Poor scalability (services must wait for responses)
- Complex orchestration logic

We need an architecture where services can:
- Communicate asynchronously
- Scale independently
- Fail without affecting other services
- React to events without being explicitly called

## Decision

We will implement an **Event-Driven Architecture** using the Publish/Subscribe pattern with Dapr Pub/Sub as the abstraction layer.

### Core Principles

1. **All State Changes Publish Events**: Any operation that changes state MUST publish an event
2. **Loose Coupling**: Publishers don't know about subscribers
3. **Eventual Consistency**: Services process events asynchronously
4. **Idempotent Consumers**: Event handlers can safely process duplicate events

### Event Schema

All events MUST follow this schema:

```json
{
  "specversion": "1.0",
  "type": "task.created",
  "source": "task-service",
  "id": "uuid-here",
  "time": "2026-02-19T10:30:00Z",
  "datacontenttype": "application/json",
  "data": {
    "task_id": "uuid-here",
    "title": "Task title",
    "priority": 1,
    "user_id": "user-uuid"
  }
}
```

### Event Categories

| Category | Events | Purpose |
|----------|--------|---------|
| Task Events | `task.created`, `task.updated`, `task.deleted`, `task.completed` | Notify about task changes |
| Reminder Events | `reminder.scheduled`, `reminder.triggered`, `reminder.acknowledged` | Coordinate reminder lifecycle |
| Recurring Events | `recurring.instance.created`, `recurring.pattern.updated` | Manage recurring task generation |

### Subscription Model

```yaml
# Example: Reminder service subscribes to task events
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
```

## Consequences

### Positive

✅ **Loose Coupling**: Services don't call each other directly
✅ **Scalability**: Each service scales based on its event queue
✅ **Fault Isolation**: Service failures don't cascade
✅ **Extensibility**: New features add subscribers without changing publishers
✅ **Audit Trail**: All events logged for debugging and compliance
✅ **Replayability**: Events can be reprocessed for recovery or new features

### Negative

⚠️ **Eventual Consistency**: Data not immediately consistent across services
⚠️ **Debugging Complexity**: Harder to trace event flows
⚠️ **Duplicate Processing**: Must handle at-least-once delivery semantics
⚠️ **Event Schema Evolution**: Changing event structure requires versioning

### Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Lost events | Low | High | Use persistent pub/sub (Redis Streams, not in-memory) |
| Duplicate events | High | Medium | Implement idempotent handlers with deduplication |
| Event ordering issues | Medium | Medium | Include timestamps; handle out-of-order events |
| Schema incompatibility | Medium | Medium | Version events; support backward compatibility |
| Event queue backlog | Medium | Medium | Monitor queue depths; implement backpressure |

## Implementation Guidelines

### Publishing Events

```javascript
// Example: Task service publishes event
await fetch('http://localhost:3500/v1.0/publish/pubsub/task-events', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'task.created',
    data: { task_id, title, priority, user_id }
  })
});
```

### Subscribing to Events

```javascript
// Example: Reminder service handles task events
app.post('/tasks/events', (req, res) => {
  const event = req.body;
  
  switch (event.type) {
    case 'task.created':
      await createReminder(event.data);
      break;
    case 'task.updated':
      await updateReminder(event.data);
      break;
  }
  
  res.sendStatus(200);
});
```

### Idempotency Pattern

```javascript
const processedEvents = new Set();

app.post('/tasks/events', async (req, res) => {
  const { id: eventId } = req.body;
  
  // Check if already processed
  if (processedEvents.has(eventId)) {
    return res.sendStatus(200); // Already processed
  }
  
  // Process event
  await handleEvent(req.body);
  
  // Mark as processed
  processedEvents.add(eventId);
  res.sendStatus(200);
});
```

## Compliance

All services MUST:
1. Publish events for all state-changing operations
2. Handle events idempotently
3. Define subscriptions in `components/subscriptions.yaml`
4. Log all received events for debugging
5. Implement retry logic for failed event processing
6. Never make synchronous calls between services for state changes

## References

- [Dapr Pub/Sub Documentation](https://docs.dapr.io/developing-applications/building-blocks/pubsub/)
- [CloudEvents Specification](https://cloudevents.io/)
- [Martin Fowler - What do you mean by "Event-Driven"?](https://martinfowler.com/articles/201701-event-driven.html)

---

*This ADR defines the communication pattern for all Phase V services. Synchronous inter-service calls for state changes are prohibited.*
