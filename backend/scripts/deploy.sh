#!/bin/bash

# Deployment Script for Solar Panel Monitor Backend

set -e

echo "🚀 Deploying Solar Panel Monitor Backend"
echo "========================================="
echo ""

# Check if wrangler.toml is configured
if grep -q "your_kv_namespace_id" wrangler.toml; then
    echo "❌ Error: wrangler.toml is not configured!"
    echo "   Please run './scripts/setup.sh' first"
    exit 1
fi

# Ask for confirmation
echo "This will deploy your Worker to Cloudflare."
echo ""
read -p "Continue with deployment? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled."
    exit 0
fi

# Deploy
echo "📦 Deploying to Cloudflare Workers..."
wrangler deploy

echo ""
echo "✅ Deployment successful!"
echo ""

# Get worker URL
WORKER_NAME=$(grep "name = " wrangler.toml | cut -d'"' -f2)
ACCOUNT_ID=$(wrangler whoami 2>&1 | grep "Account ID" | cut -d':' -f2 | xargs)

echo "🌐 Your Worker is now live!"
echo ""
echo "URLs:"
echo "  API: https://$WORKER_NAME.workers.dev"
echo "  Health: https://$WORKER_NAME.workers.dev/api/health"
echo "  WebSocket: wss://$WORKER_NAME.workers.dev/ws"
echo ""
echo "📊 Monitor logs with: npm run tail"
echo "📚 See README.md for API documentation"
