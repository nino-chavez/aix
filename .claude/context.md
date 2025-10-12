# Clear Cite - Main Application

## Project Overview

Citation analysis and query discovery application for Answer Engine Optimization (AEO) and Generative Engine Optimization (GEO). Helps brands understand how they're cited in AI-generated answers.

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript (strict mode)
- **Database:** Supabase PostgreSQL + Realtime
- **Auth:** Supabase Auth
- **Styling:** Tailwind CSS
- **Deployment:** Vercel
- **Runtime:** React 19 + Server Components

## Project Structure

```
clear-cite/
├── app/                    # Next.js App Router pages
├── components/             # React components
├── documentation/          # Docusaurus docs site (separate subdirectory)
├── docs/                   # Internal docs and ADRs
├── lib/                    # Utilities and helpers
├── .claude/                # Claude Code configuration
│   ├── README.md           # Configuration overview
│   ├── decision-framework.md  # Technical decision rubric
│   └── context.md          # This file
└── next.config.js          # Next.js configuration

```

## Domains

### Production
- `aiq.signalx.studio` - Main application
- `aiq.signalx.studio/docs` - Documentation (proxied to docs subdirectory)

### Preview
- Vercel preview deployments

## Git Repository

- **Remote:** Check with `git remote -v` in project directory
- **Branch:** `main`
- **Auto-deploy:** Yes (Vercel GitHub integration)

## Key Files

- `next.config.js` - Next.js configuration (check for rewrites, basePath)
- `.env.local` - Local environment variables (not committed)
- `.env.example` - Environment variable template
- `package.json` - Dependencies and scripts

## Related Projects

- **Documentation:** `~/Workspace/02-local-dev/apps/clear-cite/documentation/` (Docusaurus subdirectory)
- **Gateway:** `~/Workspace/02-local-dev/sites/signalx-studio-gateway/signalx-labs-gateway/`

## Development

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run dev  # Runs on port 3300
```

**Port Configuration:** This project uses port 3300 to avoid conflicts with other parallel applications in the workspace. The following ports are reserved:
- **AIQ (this project):** 3300
- Other applications: 3000, 3001, etc. (check workspace-level port assignments)

### Build
```bash
npm run build
```

### Environment Variables
Required variables are documented in `.env.example`. Copy to `.env.local` and configure:
- Supabase URL and keys
- Auth provider credentials
- Any API keys

## Decision Framework

**IMPORTANT:** Before implementing any technical solution, apply the Current → Better → Best rubric documented in `.claude/decision-framework.md`.

Key principle: Leverage built-in features (Supabase Realtime, Next.js Server Components, etc.) before building custom solutions.

## Architectural Decisions

ADRs are stored in `docs/decisions/` following the format:
```
ADR-NNN-[short-descriptive-name].md
```

Always document significant technical decisions.

## Current Configuration Tasks

### Domain Setup
- Domain configured directly in Vercel (not through gateway)
- `/docs` route needs to be proxied to documentation subdirectory
- Check `next.config.js` for rewrites configuration

### Documentation Routing
The documentation site at `documentation/` should be accessible at `/docs` via Next.js rewrites.

## Common Tasks

### Update Routes
1. Edit files in `app/` directory
2. Test locally with `npm run dev`
3. Commit and push - Vercel auto-deploys

### Add Documentation
Documentation lives in the `documentation/` subdirectory (separate Docusaurus project).
See `documentation/.claude/context.md` for docs-specific instructions.

### Database Changes
1. Use Supabase dashboard or migrations
2. Update TypeScript types if needed
3. Test with local Supabase instance if available

## Stack-Specific Best Practices

### Next.js App Router
- Prefer Server Components by default
- Use Client Components (`'use client'`) only when needed
- Leverage Server Actions for mutations
- Use proper loading and error boundaries

### Supabase
- Use Row Level Security (RLS) for data access control
- Leverage Realtime for live updates
- Use PostgreSQL functions for complex queries
- Implement proper auth patterns

### TypeScript
- Strict mode enabled
- Define proper types for all data structures
- Use Supabase generated types where possible

## Notes

- This project follows a Current → Better → Best decision framework
- Always check `.claude/decision-framework.md` before major decisions
- Document architectural decisions in ADRs
- The docs site is a subdirectory, not a separate repo
