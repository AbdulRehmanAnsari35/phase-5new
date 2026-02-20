#!/bin/bash
# Phase V Part B - Local Deployment Script
# Minikube + Full Dapr Integration

set -e

echo "============================================"
echo "Phase V Platform - Local Deployment (Part B)"
echo "============================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed"
        exit 1
    fi
    log_info "✓ Docker is installed"
    
    # Check Minikube
    if ! command -v minikube &> /dev/null; then
        log_error "Minikube is not installed"
        exit 1
    fi
    log_info "✓ Minikube is installed"
    
    # Check kubectl
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl is not installed"
        exit 1
    fi
    log_info "✓ kubectl is installed"
    
    # Check Dapr CLI
    if ! command -v dapr &> /dev/null; then
        log_error "Dapr CLI is not installed"
        exit 1
    fi
    log_info "✓ Dapr CLI is installed"
    
    # Check Helm
    if ! command -v helm &> /dev/null; then
        log_warn "Helm is not installed (optional)"
    else
        log_info "✓ Helm is installed"
    fi
}

start_minikube() {
    log_info "Starting Minikube cluster..."
    
    if minikube status | grep -q "Running"; then
        log_info "Minikube is already running"
    else
        minikube start --cpus=4 --memory=8192 --disk-size=40gb
    fi
    
    log_info "✓ Minikube cluster is running"
}

install_dapr() {
    log_info "Installing Dapr on Kubernetes..."
    
    if dapr status -k | grep -q "running"; then
        log_info "Dapr is already installed"
    else
        dapr init -k
    fi
    
    log_info "✓ Dapr is installed"
}

start_infrastructure() {
    log_info "Starting infrastructure services..."
    
    # Create namespace
    kubectl create namespace phase5 --dry-run=client -o yaml | kubectl apply -f -
    
    # Start Redis
    log_info "Starting Redis..."
    kubectl apply -f https://raw.githubusercontent.com/Bitnami/charts/master/bitnami/redis/templates/redis-master-statefulset.yaml -n phase5 2>/dev/null || \
    kubectl run redis --image=redis:7-alpine -n phase5 --port=6379 --restart=Always
    
    # Start PostgreSQL
    log_info "Starting PostgreSQL..."
    kubectl run postgres --image=postgres:15-alpine -n phase5 \
        --env=POSTGRES_USER=admin \
        --env=POSTGRES_PASSWORD=password \
        --env=POSTGRES_DB=phase5 \
        --port=5432 \
        --restart=Always
    
    log_info "✓ Infrastructure services started"
}

deploy_dapr_components() {
    log_info "Deploying Dapr components..."
    
    kubectl apply -f infrastructure/dapr/components.yaml -n phase5
    kubectl apply -f infrastructure/dapr/secrets.yaml -n phase5
    
    log_info "✓ Dapr components deployed"
}

deploy_services() {
    log_info "Deploying microservices..."
    
    # Build and load images
    log_info "Building Docker images..."
    
    for service in backend notification-service websocket-service; do
        log_info "Building $service..."
        cd services/$service
        docker build -t phase5/$service:latest .
        minikube image load phase5/$service:latest
        cd ../..
    done
    
    # Deploy to Kubernetes
    kubectl apply -f infrastructure/k8s/deployments/services.yaml -n phase5
    kubectl apply -f infrastructure/k8s/services/services.yaml -n phase5
    
    log_info "✓ Microservices deployed"
}

setup_ingress() {
    log_info "Setting up Ingress..."
    
    # Enable ingress addon
    minikube addons enable ingress
    
    # Deploy ingress
    kubectl apply -f infrastructure/k8s/ingress/ingress.yaml -n phase5
    
    log_info "✓ Ingress configured"
}

show_status() {
    echo ""
    log_info "Deployment complete!"
    echo ""
    echo "============================================"
    echo "Service Status"
    echo "============================================"
    
    kubectl get pods -n phase5
    echo ""
    
    echo "============================================"
    echo "Dapr Components"
    echo "============================================"
    
    kubectl get components -n phase5
    echo ""
    
    echo "============================================"
    echo "Access URLs"
    echo "============================================"
    echo "Backend API:     http://$(minikube ip)/api/v1/tasks"
    echo "WebSocket:       ws://$(minikube ip)/ws"
    echo "Health Check:    http://$(minikube ip)/health"
    echo ""
    
    log_info "To view logs: kubectl logs -n phase5 -l app=backend -f"
    log_info "To access dashboard: minikube dashboard"
}

# Main execution
main() {
    check_prerequisites
    start_minikube
    install_dapr
    start_infrastructure
    deploy_dapr_components
    deploy_services
    setup_ingress
    show_status
}

# Run main function
main
