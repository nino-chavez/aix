# AEO/GEO Query Discovery & Evaluation Application

**Strategic Framework for Generative Engine Optimization**

## Project Goal

Uncover how potential clients search for solutions **before they are aware of your brand or offerings** by generating unbranded, problem-focused queries and evaluating how Large Language Models (LLMs) cite your content in their responses.

### The Strategic Problem

Traditional SEO focuses on driving traffic through search engine rankings. In the era of AI-powered search (ChatGPT, Gemini, Perplexity, Claude), the game has changed:

- **2.5 billion ChatGPT prompts per day** (mainstream user behavior)
- **AI Overviews appear in 16% of US searches** (growing rapidly)
- **34.5% reduction in website clicks** when AI summaries appear
- **Zero-click answers** dominate user experience

**The Question**: How do you ensure your brand appears in AI-generated answers when users don't yet know your brand exists?

### The Solution

This application provides a systematic approach to **Answer Engine Optimization (AEO)** and **Generative Engine Optimization (GEO)**:

1. **Query Discovery Engine**: Generate unbranded, problem-focused queries that potential clients would ask before brand awareness
2. **Multi-LLM Testing Pipeline**: Execute queries across major LLMs (Claude, Gemini, GPT-4, Perplexity) to capture responses and citations
3. **Citation Analysis System**: Evaluate whether your content is cited, how strongly, and against which competitors
4. **Intelligence Dashboard**: Visualize citation gaps, competitive displacement opportunities, and content strategy recommendations

### Business Impact

**From**:
- Guessing what queries matter
- Manual LLM testing (time-consuming, inconsistent)
- No visibility into citation opportunities
- Reactive content strategy

**To**:
- Data-driven query generation (100+ queries per persona)
- Automated multi-LLM evaluation (batch processing)
- Quantified citation visibility and competitive analysis
- Proactive content gap closure

---

## Core Features

### Query Management
- **Query Library**: Organize queries into sets with tags
- **Batch Execution**: Run multiple queries across providers simultaneously
- **Real-time Status**: Live updates with <100ms latency (Supabase Realtime)
- **Query Generation**: AI-powered query generation based on personas

### Analytics & Intelligence
- **Cost Tracking**: Track API spending per query, provider, and time period
- **Budget Management**: Set budgets, receive alerts, forecast spending
- **Citation Intelligence**: Track citation patterns, volatility, and changes over time
- **Competitive Analysis**: Market share tracking, domain performance, overlap analysis
- **Content Strategy**: Gap analysis, performance tracking, refresh recommendations
- **Topic Clustering**: Auto-organize queries by semantic similarity (OpenAI embeddings)

### Automation
- **Scheduled Execution**: Cron-like query scheduling (daily/weekly/monthly)
- **Alert System**: Citation changes, budget thresholds, competitor activity
- **Auto-Optimization**: Provider selection, query caching, cost optimization

### Reporting & Collaboration
- **Custom Dashboards**: Widget-based dashboards with templates
- **Advanced Exports**: CSV, JSON, Excel*, PDF* formats
- **Scheduled Reports**: Automated email delivery of analytics
- **Public Sharing**: Token-based read-only dashboard sharing

---

## Technical Foundation

**Stack**:
- **Next.js 15**: React framework with App Router and Server Components
- **TypeScript**: Strict type safety for reliability
- **Supabase**: PostgreSQL database with Realtime subscriptions
- **Tailwind CSS**: Utility-first styling with design system
- **LLM APIs**: Claude (Anthropic), Gemini (Google), GPT-4 (OpenAI), Perplexity

**Architecture**:
- **Frontend**: Server-rendered React components
- **Backend**: Next.js API routes (serverless functions)
- **Database**: PostgreSQL with Row Level Security (RLS)
- **Real-time**: Supabase Realtime (WebSocket-based push notifications)
- **Testing**: Jest (unit) + Playwright (E2E)

**Deployment**:
- **Frontend**: Vercel (Next.js optimized hosting)
- **Database**: Supabase (managed PostgreSQL)
- **Cost**: ~$100-200/month for 1000 queries/month

---

## Quick Start

### Prerequisites
- Node.js 18+ installed
- Supabase account (free tier available)
- LLM API keys (at least one provider)

### Installation

```bash
# Clone repository
git clone <repository-url>
cd aeo-geo-app

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your API keys and Supabase credentials
```

### Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# LLM Provider API Keys
ANTHROPIC_API_KEY=your_anthropic_key
OPENAI_API_KEY=your_openai_key
GOOGLE_AI_API_KEY=your_google_ai_key
PERPLEXITY_API_KEY=your_perplexity_key
```

### Database Setup

```bash
# Link to your Supabase project
supabase link --project-ref your-project-ref

# Reset database with all migrations and seed data
supabase db reset --linked --yes

# Or apply migrations manually
supabase db push
```

### Development

```bash
# Run development server
npm run dev

# Open http://localhost:3000

# Run tests
npm test

# Run E2E tests
npm run test:e2e

# Build for production
npm run build
```

---

## Project Status

**Current Phase**: Phase 15+ (Automation & Real-time)
**Version**: 0.5.0 (Beta)
**Last Updated**: 2025-10-09

### Completed Phases

- ✅ **Phase 7**: Core Query Pipeline (query execution, multi-LLM support)
- ✅ **Phase 8**: Batch Processing (batch execution, query library)
- ✅ **Phase 10**: End-User Documentation (16 guides, Docusaurus site)
- ✅ **Phase 11**: Documentation Integration (navbar, help cards)
- ✅ **Phase 12**: UI/UX Design Transformation (design system, mobile-first)
- ✅ **Phase 13**: Cost & Budget Management (tracking, forecasting, alerts)
- ✅ **Phase 14**: Citation Intelligence (tracking, volatility, competitive analysis)
- ✅ **Phase 15**: Real-time Features (Supabase Realtime, <100ms latency)
- ✅ **Phase 16**: Content Strategy Tools (gap analysis, performance tracking, clustering)
- ✅ **Phase 18**: Reports & Dashboards (exports, custom dashboards, scheduled reports)

### Active Development

- 🚧 **Phase 15 Sprint 2-4**: Scheduled queries, alerts, auto-optimization

### Live Deployments

- **Main Application**: https://aeo-geo-app.vercel.app
- **Documentation**: https://aeo-geo-docs.vercel.app

---

## Documentation

### For End Users

**📚 Complete Documentation Site**: https://aeo-geo-docs.vercel.app

- **[Getting Started](https://aeo-geo-docs.vercel.app/docs/getting-started/installation)** - Installation, configuration, quick start
- **[User Guide](https://aeo-geo-docs.vercel.app/docs/user-guide/dashboard)** - Feature-by-feature guides
- **[Concepts](https://aeo-geo-docs.vercel.app/docs/concepts/aeo-geo)** - AEO/GEO fundamentals and strategies
- **[Workflows](https://aeo-geo-docs.vercel.app/docs/workflows/query-discovery)** - Step-by-step workflows

### For Developers

- **[Developer Guide](./DEVELOPER_GUIDE.md)** - Setup, architecture, conventions
- **[Architecture](./ARCHITECTURE.md)** - System design, data models, services
- **[Product Roadmap](./PRODUCT_ROADMAP.md)** - Feature planning and prioritization
- **[Development Milestones](./DEVELOPMENT_MILESTONES.md)** - Complete development history
- **[Deployment Guide](./DEPLOYMENT_GUIDE.md)** - Production deployment instructions
- **[Supabase Setup](./SUPABASE_SETUP.md)** - Database configuration

### Technical Decisions

- **[ADR-001: Real-time Query Status Updates](./docs/decisions/ADR-001-realtime-query-status-updates.md)** - Migration from polling to Supabase Realtime

### Phase Documentation

- **docs/**: Implementation plans and completion reports for each phase
- **docs/decisions/**: Architectural Decision Records (ADRs)

---

## Development Approach

This project is built using **Intent-Driven Engineering** with AI assistance:

- **Strategic Planning**: Human-defined goals and acceptance criteria
- **Autonomous Implementation**: AI agents handle tactical execution
- **Quality Assurance**: Multi-layer validation with automated rollback
- **Continuous Iteration**: Rapid cycles with human oversight

See `.claude/README.md` for development guidelines and decision frameworks.

---

## Contributing

This is currently a proprietary internal development project. For questions or access requests, please contact the development team.

---

## License

Proprietary - Internal Development

---

**Built with Intent-Driven Engineering**
**Solo Developer + AI Agents**
