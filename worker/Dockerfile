# Optional: Use if you prefer Docker over Nixpacks
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source files
COPY . .

# Build TypeScript
RUN npm run build

# Run the worker
CMD ["npm", "start"]
