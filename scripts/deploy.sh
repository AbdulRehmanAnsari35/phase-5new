#!/bin/bash
# Phase V Part B - Deploy Script
# Full deployment with all services

set -e

echo "============================================"
echo "Phase V Platform - Full Deployment"
echo "============================================"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Configuration
NAMESPACE="${NAMESPACE:-phase5}"
ENVIRONMENT="${ENVIRONMENT:-development}"

log_info "Environment: $ENVIRONMENT"
log_info "Namespace: $NAMESPACE"

# Create namespace
kubectl create namespace $NAMESPACE --dry-run=client -o yaml | kubectl apply -f -

# Deploy infrastructure
log_info "Deploying infrastructure..."
kubectl apply -f infrastructure/kafka/redpanda.yaml -n $NAMESPACE

# Wait for Redpanda
log_info "Waiting for Redpanda to be ready..."
kubectl wait --for=condition=Ready pod/redpanda-0 -n $NAMESPACE --timeout=300s || true

# Deploy Dapr components
log_info "Deploying Dapr components..."
kubectl apply -f infrastructure/dapr/components.yaml -n $NAMESPACE
kubectl apply -f infrastructure/dapr/secrets.yaml -n $NAMESPACE

# Build and deploy services
services=("backend" "notification-service" "websocket-service" "recurring-service")

for service in "${services[@]}"; do
    if [ -d "services/$service" ]; then
        log_info "Deploying $service..."
        cd services/$service
        
        # Build image
        docker build -t phase5/$service:latest .
        
        # Load to minikube
        minikube image load phase5/$service:latest
        
        cd ../..
    fi
done

# Deploy all services
kubectl apply -f infrastructure/k8s/deployments/ -n $NAMESPACE
kubectl apply -f infrastructure/k8s/services/ -n $NAMESPACE

# Wait for deployments
log_info "Waiting for deployments to be ready..."
kubectl wait --for=condition=available deployment --all -n $NAMESPACE --timeout=300s

# Show status
log_info "Deployment complete!"
echo ""
kubectl get all -n $NAMESPACE
