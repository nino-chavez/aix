# Build script for Railway deployment
# Builds both the shared package and the worker

set -e

echo "Building shared LLM clients package..."
cd packages/llm-clients
npm install
npm run build
cd ../..

echo "Building worker..."
cd worker
npm install
npm run build
cd ..

echo "Build complete!"
