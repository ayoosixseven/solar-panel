#!/bin/bash

# Setup Script for Solar Panel Monitor Backend
# This script will guide you through the setup process

set -e

echo "🚀 Solar Panel Monitor Backend Setup"
echo "====================================="
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo "✅ Dependencies installed"
echo ""

# Check if wrangler is available
if ! command -v wrangler &> /dev/null; then
    echo "📦 Installing Wrangler globally..."
    npm install -g wrangler
fi

echo "✅ Wrangler version: $(wrangler --version)"
echo ""

# Login to Cloudflare
echo "🔐 Logging in to Cloudflare..."
echo "   (Browser will open for authentication)"
wrangler login

echo ""
echo "📦 Creating Workers KV namespaces..."
echo ""

# Create production namespace
echo "Creating production namespace..."
PROD_OUTPUT=$(wrangler kv:namespace create SENSOR_DATA 2>&1)
PROD_ID=$(echo "$PROD_OUTPUT" | grep -oP 'id = "\K[^"]+' || echo "")

# Create preview namespace
echo "Creating preview namespace..."
PREVIEW_OUTPUT=$(wrangler kv:namespace create SENSOR_DATA --preview 2>&1)
PREVIEW_ID=$(echo "$PREVIEW_OUTPUT" | grep -oP 'id = "\K[^"]+' || echo "")

echo ""
echo "✅ KV Namespaces created!"
echo ""
echo "📝 Please update your wrangler.toml file with these IDs:"
echo ""
echo "kv_namespaces = ["
echo "  { binding = \"SENSOR_DATA\", id = \"$PROD_ID\", preview_id = \"$PREVIEW_ID\" }"
echo "]"
echo ""

# Ask if user wants to update wrangler.toml automatically
read -p "Would you like to update wrangler.toml automatically? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    # Backup original file
    cp wrangler.toml wrangler.toml.backup

    # Update wrangler.toml
    sed -i.bak "s/your_kv_namespace_id/$PROD_ID/" wrangler.toml
    sed -i.bak "s/your_preview_kv_namespace_id/$PREVIEW_ID/" wrangler.toml
    rm wrangler.toml.bak

    echo "✅ wrangler.toml updated!"
    echo "   (Original file backed up to wrangler.toml.backup)"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Review and edit wrangler.toml if needed"
echo "2. Run 'npm run dev' to test locally"
echo "3. Run 'npm run deploy' to deploy to production"
echo ""
echo "📚 See README.md for more information"
