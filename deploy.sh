#!/bin/bash

# EasyLeadFlow Docker Deployment Script
# This script helps deploy EasyLeadFlow to a Linux cloud server

set -e

echo "🚀 EasyLeadFlow Docker Deployment"
echo "=================================="

# Check if Docker and Docker Compose are installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "Visit: https://docs.docker.com/engine/install/"
    exit 1
fi

if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    echo "Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found. Creating from .env.example..."
    if [ -f ".env.example" ]; then
        cp .env.example .env
        echo "📝 Please edit .env file with your configuration before continuing."
        echo "Required variables:"
        echo "  - POSTGRES_PASSWORD"
        echo "  - SESSION_SECRET"
        echo "  - STRIPE_SECRET_KEY"
        echo "  - VITE_STRIPE_PUBLIC_KEY"
        echo "  - ANYMAILFINDER_API_KEY"
        echo "  - PUBRIO_API_KEY"
        echo "  - GOOGLE_CLIENT_ID"
        echo "  - GOOGLE_CLIENT_SECRET"
        echo "  - REPLIT_DOMAINS"
        read -p "Press Enter after you've updated the .env file..."
    else
        echo "❌ .env.example file not found. Please create .env file manually."
        exit 1
    fi
fi

# Load environment variables
source .env

# Check required environment variables
REQUIRED_VARS=("POSTGRES_PASSWORD" "SESSION_SECRET" "STRIPE_SECRET_KEY" "VITE_STRIPE_PUBLIC_KEY" "GOOGLE_CLIENT_ID" "GOOGLE_CLIENT_SECRET" "REPLIT_DOMAINS")
MISSING_VARS=()

for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        MISSING_VARS+=("$var")
    fi
done

if [ ${#MISSING_VARS[@]} -ne 0 ]; then
    echo "❌ Missing required environment variables:"
    printf '  - %s\n' "${MISSING_VARS[@]}"
    echo "Please update your .env file and try again."
    exit 1
fi

echo "✅ Environment configuration verified"

# Create necessary directories
mkdir -p logs ssl

# Build and start services
echo "🏗️  Building and starting services..."

# Stop existing containers if running
docker-compose down

# Build and start the application
docker-compose up -d --build

echo "⏳ Waiting for services to start..."
sleep 30

# Check if services are healthy
echo "🔍 Checking service health..."

# Check PostgreSQL
if docker-compose exec postgres pg_isready -U easyleadflow -d easyleadflow; then
    echo "✅ PostgreSQL is healthy"
else
    echo "❌ PostgreSQL health check failed"
    docker-compose logs postgres
    exit 1
fi

# Check application
if curl -f http://localhost:6000/api/health > /dev/null 2>&1; then
    echo "✅ Application is healthy"
else
    echo "❌ Application health check failed"
    docker-compose logs app
    exit 1
fi

echo ""
echo "🎉 Deployment completed successfully!"
echo ""
echo "📊 Service Status:"
docker-compose ps

echo ""
echo "🌐 Access your application:"
echo "   - Application: http://localhost:6000"
echo "   - Database: localhost:5432"

echo ""
echo "📝 Useful commands:"
echo "   - View logs: docker-compose logs -f"
echo "   - Stop services: docker-compose down"
echo "   - Restart services: docker-compose restart"
echo "   - View app logs: docker-compose logs -f app"
echo "   - View database logs: docker-compose logs -f postgres"

echo ""
echo "🔧 Database operations:"
echo "   - Connect to DB: docker-compose exec postgres psql -U easyleadflow -d easyleadflow"
echo "   - Run migrations: docker-compose exec app npm run db:push"

echo ""
echo "✅ Deployment complete!"
