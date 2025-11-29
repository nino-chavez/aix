# Railway Deployment Guide

This guide walks you through deploying the AIX Batch Worker to Railway.

## Prerequisites

- Railway account (https://railway.app)
- GitHub repo with worker code pushed
- Supabase database URL and credentials
- LLM API keys

## Deployment Options

### Option 1: Railway Dashboard (Recommended for First Deploy)

1. **Create Railway Account**
   - Go to https://railway.app
   - Sign up with GitHub

2. **Create New Project**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Select your repository
   - Railway will auto-detect the worker directory

3. **Configure Build Settings**
   - Go to project Settings
   - Set "Root Directory" to `worker`
   - Set "Start Command" to `npm run build && npm start`
   - Leave "Builder" as "Nixpacks" (automatic)

4. **Add Environment Variables**
   - Go to Variables tab
   - Add the following variables:

   ```
   DATABASE_URL=postgresql://...your-supabase-connection-string
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...your-service-role-key
   ANTHROPIC_API_KEY=sk-ant-...
   OPENAI_API_KEY=sk-...
   GOOGLE_AI_API_KEY=...
   PERPLEXITY_API_KEY=pplx-...
   WORKER_CONCURRENCY=3
   ```

5. **Deploy**
   - Click "Deploy"
   - Railway will build and deploy automatically
   - Check logs for any errors

### Option 2: Railway CLI (For Faster Iterations)

1. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   ```

2. **Login to Railway**
   ```bash
   railway login
   ```

3. **Initialize Project (in worker directory)**
   ```bash
   cd worker
   railway init
   ```

   Select "Create new project" or link to existing project.

4. **Set Environment Variables**
   ```bash
   # Set all required environment variables
   railway variables set DATABASE_URL="postgresql://..."
   railway variables set SUPABASE_URL="https://..."
   railway variables set SUPABASE_SERVICE_ROLE_KEY="..."
   railway variables set ANTHROPIC_API_KEY="sk-ant-..."
   railway variables set OPENAI_API_KEY="sk-..."
   railway variables set GOOGLE_AI_API_KEY="..."
   railway variables set PERPLEXITY_API_KEY="pplx-..."
   railway variables set WORKER_CONCURRENCY="3"
   ```

5. **Deploy**
   ```bash
   railway up
   ```

## Post-Deployment

### Verify Worker is Running

1. Check logs in Railway dashboard (Deployments → View Logs)
2. Look for startup message:
   ```json
   {
     "level": "info",
     "message": "Worker started and listening for jobs",
     "concurrency": 3
   }
   ```

### Test End-to-End

1. Go to your AIX app (Vercel deployment)
2. Create a batch execution with a few test queries
3. Watch batch status update in real-time
4. Check Railway logs for processing activity

### Monitor Worker Health

Railway provides automatic health checks. The worker will restart automatically if it crashes.

**View logs:**
```bash
railway logs
```

**Check service status:**
```bash
railway status
```

## Troubleshooting

### Worker Not Starting

Check environment variables are set correctly:
```bash
railway variables
```

### Connection Issues

Verify DATABASE_URL has correct format:
```
postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
```

### High Memory Usage

Reduce WORKER_CONCURRENCY:
```bash
railway variables set WORKER_CONCURRENCY="2"
```

### pg-boss Schema Not Created

The worker automatically creates the `pgboss` schema on first start. If this fails:
1. Check database permissions
2. Ensure service role key has schema creation rights
3. Check Railway logs for errors

## Cost Estimate

- Hobby plan: $5/month (512MB RAM, always-on)
- Pro plan: $20/month (8GB RAM, priority support)

Recommended: Start with Hobby plan, upgrade if needed.

## Scaling

To handle more concurrent batches:
1. Increase WORKER_CONCURRENCY (careful with database connections)
2. Deploy multiple worker instances (Railway handles load balancing)
3. Use Railway's horizontal scaling features

## Maintenance

### Update Worker Code

**Via Railway Dashboard:**
- Push to GitHub → Railway auto-deploys

**Via Railway CLI:**
```bash
railway up
```

### Restart Worker

```bash
railway restart
```

### View Real-Time Logs

```bash
railway logs --follow
```
