#!/bin/bash

# Production startup script for EasyLeadFlow
export NODE_ENV=production
export PORT=3000
export DATABASE_URL="postgresql://easyleadflow:${POSTGRES_PASSWORD}@postgres:8765/easyleadflow"

echo "Starting EasyLeadFlow in production mode..."
echo "Database: Remote PostgreSQL at postgres:8765"
echo "Port: 3000"

node dist/index.js