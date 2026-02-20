# ADR-001: Dapr as Distributed Application Runtime

## Status
Accepted

## Date
2026-02-19

## Context

The Phase V architecture requires a distributed application runtime that provides:
- Infrastructure abstraction for cloud portability
- Standardized building blocks (pub/sub, state management, service invocation)
- Support for both local development and production cloud deployment
- Minimal code changes when switching infrastructure providers

Without a proper abstraction layer, the application code would be tightly coupled to specific infrastructure choices (e.g., direct Redis calls, direct PostgreSQL connections), making it difficult to:
- Switch cloud providers
- Support multiple deployment environments
- Maintain consistent patterns across services

## Decision

We will use **Dapr (Distributed Application Runtime)** as the infrastructure abstraction layer for all microservices in the Phase V platform.

### Implementation Details

1. **Sidecar Pattern**: Each service will run with a Dapr sidecar container
2. **Component Configuration**: Infrastructure configured via YAML files in `components/` folder
3. **HTTP/gRPC APIs**: Services interact with Dapr via HTTP or gRPC APIs
4. **Declarative Configuration**: All components defined declaratively, not in code

### Components We Will Use

| Component | Purpose | Implementation |
|-----------|---------|----------------|
| Pub/Sub | Event-driven messaging | Redis Streams (dev), Cloud Event Hubs (prod) |
| State Store | Persistent state | PostgreSQL (dev/prod) |
| Bindings | External system integration | Cron for scheduled tasks |
| Secrets | Secure credential management | Kubernetes Secrets / Cloud KMS |
| Service Invocation | Inter-service communication | Dapr service discovery |

## Consequences

### Positive

✅ **Infrastructure Portability**: Switch from Redis to Azure Service Bus by changing YAML only
✅ **Clean Application Code**: Business logic not polluted with infrastructure code
✅ **Consistent Patterns**: All services follow same patterns for messaging, state, etc.
✅ **Built-in Resilience**: Dapr provides retry, circuit breaker, timeout policies
✅ **Observability**: Automatic tracing, metrics, and health endpoints
✅ **Local Development**: Same runtime locally as in production

### Negative

⚠️ **Learning Curve**: Team must learn Dapr concepts and APIs
⚠️ **Resource Overhead**: Sidecar containers consume additional CPU/memory (~50-100MB per service)
⚠️ **Additional Complexity**: Another layer in the architecture to understand and debug
⚠️ **Vendor Lock-in Risk**: While portable, heavy Dapr usage creates its own dependency

### Risks

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Dapr project discontinuation | Low | High | Dapr is CNCF project with strong backing |
| Performance overhead | Medium | Medium | Benchmark critical paths; optimize if needed |
| Debugging complexity | Medium | Medium | Invest in team training and tooling |
| Limited component support | Low | Medium | Evaluate components before committing |

## Compliance

All new services MUST:
1. Run Dapr sidecar alongside application container
2. Use Dapr APIs for pub/sub, state, and service invocation
3. Define components in `components/` folder
4. Not directly connect to infrastructure (Redis, PostgreSQL, etc.)

## References

- [Dapr Documentation](https://docs.dapr.io/)
- [Dapr GitHub Repository](https://github.com/dapr/dapr)
- [CNCF Dapr Page](https://www.cncf.io/projects/dapr/)

---

*This ADR supersedes any previous infrastructure decisions. All Phase V development must comply with this decision.*
