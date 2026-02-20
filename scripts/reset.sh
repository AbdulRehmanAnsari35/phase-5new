#!/bin/bash
# Phase V Part B - Reset Script
# Clean and reset the entire local environment

set -e

echo "============================================"
echo "Phase V Platform - Reset Environment"
echo "============================================"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

NAMESPACE="${NAMESPACE:-phase5}"

log_warn "This will delete all Phase V resources!"
read -p "Are you sure? (y/N): " confirm

if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
    log_info "Reset cancelled"
    exit 0
fi

# Delete Kubernetes resources
log_info "Deleting Kubernetes resources..."
kubectl delete namespace $NAMESPACE --ignore-not-found=true

# Delete Dapr components
log_info "Deleting Dapr components..."
kubectl delete -f infrastructure/dapr/components.yaml --ignore-not-found=true -n $NAMESPACE
kubectl delete -f infrastructure/dapr/secrets.yaml --ignore-not-found=true -n $NAMESPACE

# Stop Minikube (optional)
read -p "Stop Minikube cluster? (y/N): " stop_minikube
if [ "$stop_minikube" = "y" ] || [ "$stop_minikube" = "Y" ]; then
    log_info "Stopping Minikube..."
    minikube stop
fi

# Clean Docker images
read -p "Remove Docker images? (y/N): " clean_images
if [ "$clean_images" = "y" ] || [ "$clean_images" = "Y" ]; then
    log_info "Removing Docker images..."
    docker rmi phase5/backend:latest 2>/dev/null || true
    docker rmi phase5/notification-service:latest 2>/dev/null || true
    docker rmi phase5/websocket-service:latest 2>/dev/null || true
    docker rmi phase5/recurring-service:latest 2>/dev/null || true
    docker rmi phase5/frontend:latest 2>/dev/null || true
fi

log_info "Reset complete!"
echo ""
log_info "To start fresh, run: ./scripts/start-local.sh"
