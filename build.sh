# Build script for Railway deployment
# Builds both the shared package and the worker

set -e

echo "Building shared LLM clients package..."
cd packages/llm-clients
rm -rf node_modules package-lock.json
npm install
npm run build
cd ../..

echo "Building worker..."
cd worker
rm -rf node_modules package-lock.json
npm install
npm run build
cd ..

echo "Build complete!"
