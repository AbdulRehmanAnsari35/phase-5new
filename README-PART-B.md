# Phase V Platform - Part B
## Local Deployment with Minikube + Full Dapr Integration

**Version:** 2.0.0  
**Architecture:** Production-Grade Distributed System  
**Runtime:** Kubernetes + Dapr Sidecar Model

---

## 🏗️ Architecture Overview

Phase V Part B implements a **production-simulation platform** with:

- **Local Kubernetes Cluster** (Minikube) for orchestration
- **Dapr Sidecars** for distributed application runtime
- **Pub/Sub Messaging** via Redis/Kafka (Redpanda)
- **State Management** through Dapr abstraction
- **Service-to-Service Invocation** with retry/fault tolerance
- **Real-time Communication** via WebSocket service
- **Event-Driven Architecture** with scheduled bindings

### Service Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Kubernetes Cluster                        │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Dapr Sidecar Model                       │   │
│  │                                                        │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │   │
│  │  │   Backend   │  │Notification │  │  WebSocket  │   │   │
│  │  │   (3001)    │  │  (3004)     │  │  (3005)     │   │   │
│  │  │   + Dapr    │  │  + Dapr     │  │  + Dapr     │   │   │
│  │  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘   │   │
│  │         │                │                │           │   │
│  │         └────────────────┴────────────────┘           │   │
│  │                          │                             │   │
│  │              ┌───────────▼───────────┐                │   │
│  │              │   Dapr Pub/Sub        │                │   │
│  │              │   (Redis/Kafka)       │                │   │
│  │              └───────────┬───────────┘                │   │
│  └──────────────────────────┼──────────────────────────┘   │
│                             │                                │
│              ┌──────────────▼──────────────┐                │
│              │   Infrastructure             │                │
│              │   - PostgreSQL (State)       │                │
│              │   - Redis (Cache/PubSub)     │                │
│              │   - Redpanda (Kafka)         │                │
│              └──────────────────────────────┘               │
└─────────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
project-root/
│
├── services/
│   ├── frontend/                    # React Vite UI (Port 5173)
│   │   ├── src/
│   │   │   ├── App.jsx
│   │   │   ├── api.js
│   │   │   └── main.jsx
│   │   ├── index.html
│   │   ├── package.json
│   │   └── vite.config.js
│   │
│   ├── backend/                     # Core API Service (Port 3001)
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── config/
│   │   │   ├── routes/
│   │   │   └── utils/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── Dockerfile
│   │
│   ├── notification-service/        # Notifications via Dapr (Port 3004)
│   │   ├── src/
│   │   │   ├── index.ts             # Dapr Pub/Sub integration
│   │   │   └── utils/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── Dockerfile
│   │
│   ├── recurring-service/           # Scheduled tasks (Port 3003)
│   │   └── (from Part A)
│   │
│   └── websocket-service/           # Real-time sync (Port 3005)
│       ├── src/
│       │   ├── index.ts             # WebSocket server
│       │   └── utils/
│       ├── package.json
│       ├── tsconfig.json
│       └── Dockerfile
│
├── infrastructure/
│   ├── k8s/
│   │   ├── deployments/
│   │   │   └── services.yaml        # K8s deployments with Dapr annotations
│   │   ├── services/
│   │   │   └── services.yaml        # K8s service definitions
│   │   └── ingress/
│   │       └── ingress.yaml         # NGINX Ingress configuration
│   │
│   ├── dapr/
│   │   ├── components.yaml          # Pub/Sub, State Store, Cron, Kafka
│   │   └── secrets.yaml             # Kubernetes secrets
│   │
│   └── kafka/
│       └── redpanda.yaml            # Redpanda (Kafka-compatible) setup
│
├── scripts/
│   ├── start-local.sh               # Full local deployment script
│   ├── deploy.sh                    # Production deployment script
│   └── reset.sh                     # Environment reset script
│
├── components/                      # Local Dapr components
│   ├── pubsub.yaml
│   ├── state-store.yaml
│   ├── cron-binding.yaml
│   └── subscriptions.yaml
│
├── database/
│   └── init.sql                     # PostgreSQL schema
│
└── docker-compose.yml               # Local development (optional)
```

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Docker Desktop | 20+ | Container runtime |
| Minikube | 1.32+ | Local Kubernetes |
| kubectl | 1.28+ | K8s CLI |
| Dapr CLI | 1.12+ | Dapr management |
| Helm | 3.13+ | Package manager (optional) |
| Node.js | 20+ | Local development |

### Installation

#### 1. Install Prerequisites

```bash
# Install Minikube
winget install minikube

# Install Dapr CLI
winget install dapr.cli

# Install kubectl
winget install kubectl

# Install Helm
winget install Helm.Helm
```

#### 2. Start Local Environment

```bash
# Full automated deployment
./scripts/start-local.sh
```

This will:
- ✅ Start Minikube cluster
- ✅ Install Dapr on Kubernetes
- ✅ Deploy Redis and PostgreSQL
- ✅ Deploy Dapr components (pubsub, statestore, cron)
- ✅ Build and deploy all microservices
- ✅ Configure NGINX Ingress

#### 3. Manual Step-by-Step

```bash
# Start Minikube
minikube start --cpus=4 --memory=8192

# Initialize Dapr
dapr init -k

# Create namespace
kubectl create namespace phase5

# Deploy infrastructure
kubectl apply -f infrastructure/dapr/components.yaml -n phase5
kubectl apply -f infrastructure/dapr/secrets.yaml -n phase5

# Build services
cd services/backend && docker build -t phase5/backend:latest .
cd ../notification-service && docker build -t phase5/notification-service:latest .
cd ../websocket-service && docker build -t phase5/websocket-service:latest .

# Load images to Minikube
minikube image load phase5/backend:latest
minikube image load phase5/notification-service:latest
minikube image load phase5/websocket-service:latest

# Deploy services
kubectl apply -f infrastructure/k8s/deployments/services.yaml -n phase5
kubectl apply -f infrastructure/k8s/services/services.yaml -n phase5

# Enable ingress
minikube addons enable ingress
kubectl apply -f infrastructure/k8s/ingress/ingress.yaml -n phase5
```

---

## 🔧 Service Details

### Backend Service (Port 3001)

Core API service with Dapr integration.

**Features:**
- Task CRUD operations
- Dapr state management
- Event publishing via Dapr Pub/Sub

**Endpoints:**
```bash
GET  /api/v1/tasks          # List tasks
POST /api/v1/tasks          # Create task
GET  /api/v1/tasks/:id      # Get task
PUT  /api/v1/tasks/:id      # Update task
DEL  /api/v1/tasks/:id      # Delete task
GET  /health                # Health check
```

### Notification Service (Port 3004)

Event-driven notification processor.

**Features:**
- Dapr Pub/Sub subscription
- Email/Push/SMS notifications
- Event routing

**Subscription Topics:**
- `notifications` - General notifications
- `reminders` - Reminder events

### WebSocket Service (Port 3005)

Real-time bidirectional communication.

**Features:**
- WebSocket connections
- Client broadcasting
- Redis-backed pub/sub

**Endpoints:**
```bash
WS /ws                       # WebSocket endpoint
POST /api/v1/broadcast       # Broadcast to all clients
GET  /health                 # Health check (shows connected clients)
```

### Recurring Service (Port 3003)

Scheduled task automation.

**Features:**
- Cron-based scheduling
- Dapr cron binding
- Instance generation

---

## 📡 Dapr Components

### Pub/Sub (Redis)

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: pubsub
spec:
  type: pubsub.redis
  metadata:
  - name: redisHost
    value: "redis-master:6379"
```

**Usage:**
```typescript
// Publish
await daprClient.pubsub.publish('pubsub', 'task.events', data);

// Subscribe (via route in app)
app.post('/notifications', (req, res) => { ... });
```

### State Store (PostgreSQL)

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: statestore
spec:
  type: state.postgresql
```

**Usage:**
```typescript
// Save state
await daprClient.state.save('statestore', [{ key: 'task:123', value: data }]);

// Get state
const task = await daprClient.state.get('statestore', 'task:123');
```

### Cron Binding

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: cron
spec:
  type: bindings.cron
  metadata:
  - name: schedule
    value: "@every 1m"
```

Triggers reminder checks every minute.

---

## 🎯 Access Points

### Local Development (Docker Compose)

| Service | URL | Health |
|---------|-----|--------|
| Frontend | http://localhost:5173 | - |
| Backend | http://localhost:3001 | http://localhost:3001/health |
| Notification | http://localhost:3004 | http://localhost:3004/health |
| WebSocket | ws://localhost:3005 | http://localhost:3005/health |
| Recurring | http://localhost:3003 | http://localhost:3003/health |

### Kubernetes (Minikube)

```bash
# Get Minikube IP
minikube ip

# Access via Ingress (phase5.local)
# Add to hosts file: <minikube-ip> phase5.local

Backend:       http://phase5.local/api/v1/tasks
WebSocket:     ws://phase5.local/ws
Health:        http://phase5.local/health
Frontend:      http://phase5.local/

# Or use kubectl port-forward
kubectl port-forward svc/backend 3001:80 -n phase5
kubectl port-forward svc/websocket-service 3005:3005 -n phase5
```

---

## 🛠️ Operations

### View Logs

```bash
# All services
kubectl logs -n phase5 -l app=backend -f

# Specific pod
kubectl logs -n phase5 <pod-name> -f

# Dapr sidecar logs
kubectl logs -n phase5 <pod-name> -c daprd -f
```

### Scale Services

```bash
kubectl scale deployment backend --replicas=5 -n phase5
```

### Check Dapr Status

```bash
dapr status -k
kubectl get components -n phase5
kubectl get configurations -n phase5
```

### Reset Environment

```bash
./scripts/reset.sh
```

---

## 🧪 Testing

### Test Pub/Sub

```bash
# Publish event
curl -X POST http://localhost:3500/v1.0/publish/pubsub/notifications \
  -H "Content-Type: application/json" \
  -d '{"type":"test","message":"Hello from Dapr"}'

# Check notification service logs
kubectl logs -n phase5 -l app=notification-service -f
```

### Test State Store

```bash
# Save state via Dapr
curl -X POST http://localhost:3500/v1.0/state/statestore \
  -H "Content-Type: application/json" \
  -d '[{
    "key": "task:123",
    "value": {"title":"Test Task","status":"pending"}
  }]'

# Get state
curl http://localhost:3500/v1.0/state/statestore/task:123
```

### Test WebSocket

```javascript
const ws = new WebSocket('ws://localhost:3005/ws');

ws.onopen = () => {
  console.log('Connected!');
  ws.send(JSON.stringify({ type: 'hello', data: 'test' }));
};

ws.onmessage = (event) => {
  console.log('Received:', JSON.parse(event.data));
};
```

---

## 📊 Monitoring

### Dapr Dashboard

```bash
dapr dashboard -k
# Access at http://localhost:8080
```

### Metrics

```bash
# Port forward Prometheus
kubectl port-forward svc/prometheus 9090 -n monitoring

# Access metrics endpoint
curl http://localhost:9090/metrics
```

### Distributed Tracing

```bash
# Deploy Jaeger
kubectl apply -f https://raw.githubusercontent.com/dapr/components-contrib/master/tests/config/jaeger.yaml

# Access Jaeger UI
kubectl port-forward svc/jaeger-query 16686 -n default
```

---

## 🔐 Security

### Secrets Management

Secrets are stored in Kubernetes Secrets and accessed via Dapr:

```bash
kubectl get secrets -n phase5
```

### Service Authentication

Dapr handles service-to-service authentication automatically.

---

## 🎯 Production Deployment

### Build Images

```bash
docker build -t phase5/backend:1.0.0 ./services/backend
docker build -t phase5/notification-service:1.0.0 ./services/notification-service
docker build -t phase5/websocket-service:1.0.0 ./services/websocket-service
```

### Push to Registry

```bash
docker push phase5/backend:1.0.0
docker push phase5/notification-service:1.0.0
docker push phase5/websocket-service:1.0.0
```

### Deploy to Production

```bash
ENVIRONMENT=production NAMESPACE=phase5-prod ./scripts/deploy.sh
```

---

## 📚 Documentation

- [Architecture](SP.CONSTITUTION.md)
- [Specification](SP.SPECIFY.md)
- [Implementation Plan](SP.PLAN.md)
- [API Docs](docs/api/)

---

## 🆘 Troubleshooting

### Minikube Issues

```bash
minikube delete
minikube start --cpus=4 --memory=8192
```

### Dapr Issues

```bash
dapr uninstall -k
dapr init -k
```

### Service Not Starting

```bash
# Check pod status
kubectl get pods -n phase5

# Describe pod
kubectl describe pod <pod-name> -n phase5

# Check events
kubectl get events -n phase5 --sort-by='.lastTimestamp'
```

---

**Phase V Part B - Production-Grade Local Deployment** 🚀
