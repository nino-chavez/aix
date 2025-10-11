#!/bin/bash

# Deploy AIQ Documentation to Vercel
# This script deploys the Docusaurus documentation from the documentation/ folder

set -e  # Exit on error

echo "🚀 Deploying AIQ Documentation..."
echo ""

# Check if we're in the documentation directory
if [ ! -f "docusaurus.config.ts" ]; then
    echo "❌ Error: Must run this script from the documentation/ directory"
    echo "   Current directory: $(pwd)"
    echo "   Expected file: docusaurus.config.ts"
    exit 1
fi

echo "✓ Confirmed in documentation directory"
echo ""

# Check if .vercel directory exists
if [ ! -d ".vercel" ]; then
    echo "📝 First time deployment - Vercel will prompt you to link project"
    echo ""
fi

# Deploy to production
echo "🏗️  Building and deploying to production..."
echo ""

vercel --prod

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📍 Your documentation should be available at:"
echo "   - Direct: https://aiq-docs.vercel.app"
echo "   - Proxied: https://aiq.signalx.studio/docs"
echo ""
