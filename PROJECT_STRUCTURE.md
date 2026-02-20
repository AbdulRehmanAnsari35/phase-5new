# Phase V Project Structure

**Generated:** February 19, 2026  
**Version:** 1.0.0

---

## Complete Directory Structure

```
F:\phase_5\
│
├── 📄 SP.CONSTITUTION.md              # Architecture governing document
├── 📄 SP.SPECIFY.md                   # Detailed technical specification
├── 📄 SP.PLAN.md                      # Implementation execution roadmap
├── 📄 SP.TASK.md                      # Task management specification
├── 📄 docker-compose.yml              # Local development environment
├── 📄 README.md                       # Project overview
├── 📄 .gitignore                      # Git ignore rules
├── 📄 .env.example                    # Environment variables template
│
├── 📁 .github/                        # GitHub configuration
│   ├── 📁 workflows/                  # CI/CD pipelines
│   │   ├── ci-cd.yml                  # Main CI/CD pipeline
│   │   ├── deploy-staging.yml         # Staging deployment
│   │   ├── deploy-production.yml      # Production deployment
│   │   └── security-scan.yml          # Security scanning
│   └── 📁 ISSUE_TEMPLATE/             # Issue templates
│       ├── bug_report.md
│       ├── feature_request.md
│       └── incident_report.md
│
├── 📁 .qwen/                          # Qwen agent configuration
│   ├── 📁 agents/                     # Agent configurations
│   │   ├── audit-log-manager.md
│   │   ├── orchestrator-agent.md
│   │   ├── prod-monitor.md
│   │   └── production-monitor.md
│   └── 📁 skills/                     # Agent skills documentation
│       └── skills.md                  # Complete agent skills directory
│
├── 📁 components/                     # Dapr components configuration
│   ├── 📄 pubsub.yaml                 # Pub/Sub component (Redis)
│   ├── 📄 state-store.yaml            # State store component (PostgreSQL)
│   ├── 📄 cron-binding.yaml           # Cron binding for recurring tasks
│   └── 📄 subscriptions.yaml          # Event subscriptions
│
├── 📁 config/                         # Application configuration
│   ├── 📁 local/                      # Local development config
│   │   ├── app.config.yaml
│   │   └── secrets.yaml
│   ├── 📁 staging/                    # Staging environment config
│   │   ├── app.config.yaml
│   │   └── secrets.yaml
│   └── 📁 production/                 # Production environment config
│       ├── app.config.yaml
│       └── secrets.yaml
│
├── 📁 database/                       # Database schemas and migrations
│   ├── 📄 init.sql                    # Initial database schema
│   ├── 📄 seed.sql                    # Seed data
│   └── 📁 migrations/                 # Database migrations
│       ├── 001_create_tasks.sql
│       ├── 002_create_reminders.sql
│       └── 003_create_recurring_patterns.sql
│
├── 📁 docs/                           # Documentation
│   ├── 📁 api/                        # API documentation
│   │   ├── README.md
│   │   ├── tasks-api.md
│   │   ├── reminders-api.md
│   │   └── recurring-api.md
│   ├── 📁 architecture/               # Architecture documentation
│   │   ├── README.md
│   │   ├── overview.md
│   │   ├── decisions.md
│   │   └── diagrams/
│   ├── 📁 deployment/                 # Deployment guides
│   │   ├── README.md
│   │   ├── local-development.md
│   │   ├── staging.md
│   │   └── production.md
│   ├── 📁 operations/                 # Operations runbooks
│   │   ├── README.md
│   │   ├── monitoring.md
│   │   ├── incident-response.md
│   │   └── rollback.md
│   └── 📁 tutorials/                  # Tutorials and how-tos
│       ├── README.md
│       ├── getting-started.md
│       └── advanced-features.md
│
├── 📁 history/                        # Project history
│   ├── 📄 README.md                   # History folder guide
│   ├── 📄 CHANGELOG.md                # Version history
│   └── 📁 adrs/                       # Architectural Decision Records
│       ├── 📄 ADR-001-dapr-runtime.md
│       ├── 📄 ADR-002-event-driven-architecture.md
│       ├── 📄 ADR-003-postgresql-data-store.md
│       └── 📄 ADR-004-redis-pubsub-cache.md
│
├── 📁 infrastructure/                 # Infrastructure as Code
│   ├── 📁 terraform/                  # Terraform configurations
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   ├── modules/
│   │   └── environments/
│   ├── 📁 helm/                       # Helm charts
│   │   ├── phase5/
│   │   │   ├── Chart.yaml
│   │   │   ├── values.yaml
│   │   │   └── templates/
│   │   └── charts/
│   └── 📁 scripts/                    # Infrastructure scripts
│       ├── setup.sh
│       ├── teardown.sh
│       └── backup.sh
│
├── 📁 k8s/                            # Kubernetes manifests
│   ├── 📁 common/                     # Common resources
│   │   ├── namespace.yaml
│   │   ├── dapr-config.yaml
│   │   ├── components/
│   │   └── config/
│   ├── 📁 staging/                    # Staging deployments
│   │   ├── task-service-deployment.yaml
│   │   ├── reminder-service-deployment.yaml
│   │   ├── recurring-service-deployment.yaml
│   │   ├── hpa.yaml
│   │   └── services.yaml
│   ├── 📁 production/                 # Production deployments
│   │   ├── task-service-deployment.yaml
│   │   ├── reminder-service-deployment.yaml
│   │   ├── recurring-service-deployment.yaml
│   │   ├── hpa.yaml
│   │   ├── pdb.yaml
│   │   └── services.yaml
│   ├── 📁 monitoring/                 # Monitoring stack
│   │   ├── prometheus/
│   │   ├── grafana/
│   │   └── alertmanager/
│   └── 📁 logging/                    # Logging stack
│       ├── fluent-bit/
│       └── elasticsearch/
│
├── 📁 logs/                           # Application logs (local)
│   └── 📄 .gitkeep
│
├── 📁 reports/                        # Generated reports
│   ├── 📁 test-results/
│   ├── 📁 coverage/
│   ├── 📁 security/
│   └── 📄 .gitkeep
│
├── 📁 scripts/                        # Utility scripts
│   ├── 📁 deploy/                     # Deployment scripts
│   │   ├── deploy-local.sh
│   │   ├── deploy-staging.sh
│   │   └── deploy-production.sh
│   ├── 📁 backup/                     # Backup scripts
│   │   ├── backup-db.sh
│   │   └── restore-db.sh
│   └── 📁 migration/                  # Migration scripts
│       ├── migrate-up.sh
│       └── migrate-down.sh
│
├── 📁 services/                       # Microservices
│   │
│   ├── 📁 task-service/               # Task Management Service
│   │   ├── 📄 package.json
│   │   ├── 📄 tsconfig.json
│   │   ├── 📄 Dockerfile
│   │   ├── 📄 .env.example
│   │   ├── 📁 src/                    # Source code
│   │   │   ├── 📄 index.ts            # Entry point
│   │   │   ├── 📁 routes/             # API routes
│   │   │   │   └── tasks.routes.ts
│   │   │   ├── 📁 controllers/        # Request handlers
│   │   │   │   └── tasks.controller.ts
│   │   │   ├── 📁 services/           # Business logic
│   │   │   │   └── tasks.service.ts
│   │   │   ├── 📁 repositories/       # Data access
│   │   │   │   └── tasks.repository.ts
│   │   │   ├── 📁 middleware/         # Express middleware
│   │   │   │   ├── auth.middleware.ts
│   │   │   │   └── error.middleware.ts
│   │   │   ├── 📁 validators/         # Input validation
│   │   │   │   └── task.validator.ts
│   │   │   ├── 📁 types/              # TypeScript types
│   │   │   │   ├── task.types.ts
│   │   │   │   └── event.types.ts
│   │   │   ├── 📁 events/             # Event publishing
│   │   │   │   └── task.event.publisher.ts
│   │   │   ├── 📁 utils/              # Utility functions
│   │   │   │   ├── logger.ts
│   │   │   │   └── uuid.ts
│   │   │   └── 📁 config/             # Configuration
│   │   │       └── index.ts
│   │   ├── 📁 tests/                  # Tests
│   │   │   ├── 📁 unit/
│   │   │   ├── 📁 integration/
│   │   │   └── 📁 e2e/
│   │   └── 📁 dist/                   # Compiled output
│   │
│   ├── 📁 reminder-service/           # Reminder Service
│   │   ├── 📄 package.json
│   │   ├── 📄 tsconfig.json
│   │   ├── 📄 Dockerfile
│   │   ├── 📄 .env.example
│   │   ├── 📁 src/
│   │   │   ├── 📄 index.ts
│   │   │   ├── 📁 routes/
│   │   │   ├── 📁 controllers/
│   │   │   ├── 📁 services/
│   │   │   ├── 📁 repositories/
│   │   │   ├── 📁 middleware/
│   │   │   ├── 📁 validators/
│   │   │   ├── 📁 types/
│   │   │   ├── 📁 events/
│   │   │   ├── 📁 utils/
│   │   │   ├── 📁 config/
│   │   │   └── 📁 schedulers/         # Reminder schedulers
│   │   │       └── reminder.scheduler.ts
│   │   ├── 📁 tests/
│   │   └── 📁 dist/
│   │
│   └── 📁 recurring-service/          # Recurring Task Service
│       ├── 📄 package.json
│       ├── 📄 tsconfig.json
│       ├── 📄 Dockerfile
│       ├── 📄 .env.example
│       ├── 📁 src/
│       │   ├── 📄 index.ts
│       │   ├── 📁 routes/
│       │   ├── 📁 controllers/
│       │   ├── 📁 services/
│       │   ├── 📁 repositories/
│       │   ├── 📁 middleware/
│       │   ├── 📁 validators/
│       │   ├── 📁 types/
│       │   ├── 📁 events/
│       │   ├── 📁 utils/
│       │   ├── 📁 config/
│       │   └── 📁 engines/            # Recurring engines
│       │       ├── pattern.engine.ts
│       │       └── instance.engine.ts
│       ├── 📁 tests/
│       └── 📁 dist/
│
├── 📁 tests/                          # Test suites
│   ├── 📁 unit/                       # Unit tests
│   │   ├── task-service/
│   │   ├── reminder-service/
│   │   └── recurring-service/
│   ├── 📁 integration/                # Integration tests
│   │   ├── api/
│   │   ├── database/
│   │   └── events/
│   ├── 📁 e2e/                        # End-to-end tests
│   │   ├── flows/
│   │   └── scenarios/
│   ├── 📁 load/                       # Load tests
│   │   ├── task-service.js
│   │   └── scenarios/
│   └── 📁 chaos/                      # Chaos tests
│       ├── failure-scenarios/
│       └── recovery-tests/
│
└── 📁 tmp/                            # Temporary files
    └── 📄 .gitkeep
```

---

## Key Directories Explained

### Core Documentation
| Directory | Purpose |
|-----------|---------|
| `/` | Root constitution, specifications, and plans |
| `/docs/` | Comprehensive documentation |
| `/history/` | Project history and ADRs |

### Infrastructure
| Directory | Purpose |
|-----------|---------|
| `/components/` | Dapr component configurations |
| `/k8s/` | Kubernetes manifests |
| `/infrastructure/` | IaC (Terraform, Helm) |
| `/config/` | Environment configurations |

### Services
| Directory | Purpose |
|-----------|---------|
| `/services/task-service/` | Task management microservice |
| `/services/reminder-service/` | Reminder and notification service |
| `/services/recurring-service/` | Recurring task automation service |

### Testing
| Directory | Purpose |
|-----------|---------|
| `/tests/unit/` | Unit tests for individual components |
| `/tests/integration/` | Integration tests between components |
| `/tests/e2e/` | End-to-end workflow tests |
| `/tests/load/` | Performance and load tests |
| `/tests/chaos/` | Chaos engineering tests |

### Operations
| Directory | Purpose |
|-----------|---------|
| `/scripts/` | Deployment and utility scripts |
| `/logs/` | Local development logs |
| `/reports/` | Generated reports (test, security, coverage) |

---

## Service Structure Template

Each microservice follows this standard structure:

```
service-name/
├── src/
│   ├── index.ts              # Entry point
│   ├── routes/               # API route definitions
│   ├── controllers/          # Request handlers
│   ├── services/             # Business logic
│   ├── repositories/         # Data access layer
│   ├── middleware/           # Express middleware
│   ├── validators/           # Input validation schemas
│   ├── types/                # TypeScript types/interfaces
│   ├── events/               # Event publishers/subscribers
│   ├── utils/                # Utility functions
│   └── config/               # Service configuration
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── dist/                     # Compiled JavaScript
├── package.json
├── tsconfig.json
├── Dockerfile
└── .env.example
```

---

## File Naming Conventions

### Source Files
- **Routes:** `*.routes.ts` or `*.route.ts`
- **Controllers:** `*.controller.ts`
- **Services:** `*.service.ts`
- **Repositories:** `*.repository.ts`
- **Middleware:** `*.middleware.ts`
- **Validators:** `*.validator.ts` or `*.validation.ts`
- **Types:** `*.types.ts` or `*.interfaces.ts`
- **Events:** `*.event.ts` or `*.events.ts`
- **Config:** `config.ts` or `index.ts`

### Configuration Files
- **Kubernetes:** `*-deployment.yaml`, `*-service.yaml`, `*-config.yaml`
- **Dapr:** `pubsub.yaml`, `state-store.yaml`, `subscriptions.yaml`
- **Environment:** `.env.local`, `.env.staging`, `.env.production`

### Test Files
- **Unit:** `*.test.ts` or `*.spec.ts`
- **Integration:** `*.integration.test.ts`
- **E2E:** `*.e2e.test.ts`
- **Load:** `*.load.js` or `*.perf.js`

---

## Next Steps

1. ✅ **Folder Structure Created** - All directories are in place
2. 🔄 **Initialize Services** - Create package.json and TypeScript config
3. 🔄 **Setup Dapr Components** - Configure pubsub and state store
4. 🔄 **Create Database Schema** - Implement init.sql
5. 🔄 **Implement Services** - Start with Task Service
6. 🔄 **Write Tests** - Unit, integration, and E2E tests
7. 🔄 **Deploy Locally** - Test with docker-compose
8. 🔄 **Deploy to Staging** - Kubernetes deployment
9. 🔄 **Deploy to Production** - Production release

---

**Ready for Implementation!** 🚀

*Last Updated: February 19, 2026*
