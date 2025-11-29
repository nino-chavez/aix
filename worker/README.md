# AIX Batch Worker

Background worker service for processing batch query executions using pg-boss (PostgreSQL-based job queue).

## Architecture

```
Next.js API (Vercel) → pg-boss → PostgreSQL (Supabase) → Worker polls → Processes batches
```

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in:

```bash
DATABASE_URL=postgresql://...  # Your Supabase connection string
SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=...
ANTHROPIC_API_KEY=...
OPENAI_API_KEY=...
GOOGLE_AI_API_KEY=...
PERPLEXITY_API_KEY=...
WORKER_CONCURRENCY=3  # Number of concurrent jobs
```

### 3. Run Locally

```bash
npm run dev
```

### 4. Build for Production

```bash
npm run build
npm start
```

## Deployment (Railway)

### Option 1: Railway CLI

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Initialize project
railway init

# Add environment variables
railway variables set DATABASE_URL="postgresql://..."
railway variables set SUPABASE_URL="https://..."
railway variables set SUPABASE_SERVICE_ROLE_KEY="..."
# ... add all other env vars

# Deploy
railway up
```

### Option 2: Railway Dashboard

1. Go to https://railway.app
2. Create new project
3. Connect to GitHub repo
4. Set root directory to `/worker`
5. Add environment variables in settings
6. Deploy

## Monitoring

Worker logs are structured JSON and can be viewed in:
- Railway dashboard (Deployments → Logs)
- Local console when running `npm run dev`

## How It Works

1. **Job Creation**: Next.js API creates job record in `batch_executions` table and enqueues via pg-boss
2. **Worker Polling**: Worker polls pg-boss queue every 5 seconds
3. **Job Processing**: Worker claims job, processes queries, updates progress
4. **Completion**: Worker marks job as completed/failed in database

## Cancellation

Users can cancel batches via UI. Worker checks for cancellation before each query and exits gracefully.

## Cost Control

- Budget limits enforced during execution
- Stops processing if limit exceeded
- Tracks actual costs in real-time
