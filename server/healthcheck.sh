#!/bin/bash
# Health check script for GraphRAG Engine backend service
# Used by Docker HEALTHCHECK instruction

set -e

# Check if the application is running by hitting the health endpoint
if curl -f http://localhost:8000/health >/dev/null 2>&1; then
    # Additional checks for database connectivity
    if curl -f http://localhost:8000/api/v1/health >/dev/null 2>&1; then
        echo "Health check passed"
        exit 0
    else
        echo "Database connectivity check failed"
        exit 1
    fi
else
    echo "Application health check failed"
    exit 1
fi