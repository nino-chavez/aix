# AIQ (Answer Intelligence Quotient)

**Measure Your AI Visibility - AI Answer Intelligence Platform**

*Formerly Clear Cite*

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

AIQ provides a systematic approach to measuring and improving your **Answer Intelligence Quotient** - your brand's visibility score in AI-generated answers:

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
- **AEO Readiness Score**: 0-100 score measuring brand readiness for AI search engines (see below)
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

## AEO Readiness Score

**Feature Status**: ✅ Live (Feature 1, Week 1-2)

The **AEO (Answer Engine Optimization) Readiness Score** is a comprehensive 0-100 metric that measures how well your brand is positioned to appear in AI-generated answers across multiple LLM platforms.

### How It Works

The score combines **4 weighted dimensions**:

| Dimension | Weight | What It Measures | Status |
|-----------|--------|------------------|--------|
| **Visibility** | 30% | Citation rate, mention frequency, platform coverage | ✅ Live |
| **Content Readiness** | 25% | Structured data, factual density, crawlability | ⏳ Week 5-7 |
| **Data Quality** | 25% | Citation diversity, information accuracy | ✅ Live |
| **AI Optimization** | 20% | Semantic markup, FAQ coverage, answer formatting | ⏳ Week 5-7 |

### Score Ranges

- **76-100 (Excellent)**: Strong AI visibility, minimal optimization needed
- **51-75 (Good)**: Solid foundation, targeted improvements recommended
- **26-50 (Needs Improvement)**: Significant gaps, strategic intervention required
- **0-25 (Critical)**: Limited AI visibility, urgent action needed

### Key Metrics

**Visibility (30% weight)**:
- Citation Rate: % of queries where your brand appears
- Mention Frequency: Average citations per query
- Platform Coverage: % of LLM platforms citing your brand (Claude, GPT-4, Gemini, Perplexity)

**Data Quality (25% weight)**:
- Citation Diversity: Variety of domains citing your content (unique domains / total citations)
- Information Accuracy: Consistency across platforms (stub: returns 100 in Week 1-2)

**Content Readiness (25% weight)** - *Coming Week 5-7*:
- Structured Data: Schema.org markup coverage
- Factual Density: Facts per 100 words
- Crawlability: Robots.txt, sitemap quality

**AI Optimization (20% weight)** - *Coming Week 5-7*:
- Semantic Markup: AI-specific Schema.org tags
- FAQ Coverage: FAQ pages and schema
- Answer Formatting: Content optimized for direct answers

### Usage

**Dashboard Access**:
```
Navigate to: Dashboard > Assessments
```

**API Access**:
```typescript
// POST /api/assessments/score
const response = await fetch('/api/assessments/score', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    organization_id: 'your-org-id',
    date_range_days: 90, // optional, default 90
  })
});

const { data } = await response.json();
// data.overall: 0-100
// data.visibility: 0-100
// data.contentReadiness: 0-100 (stub: 50)
// data.dataQuality: 0-100
// data.aiOptimization: 0-100 (stub: 50)
// data.status: 'critical' | 'needsImprovement' | 'good' | 'excellent'
```

**Requirements**:
- Minimum 5 completed queries in the date range
- At least one LLM provider configured with API keys

### Week 1-2 Limitations

**What's Available Now**:
- ✅ Visibility scoring (citation-based metrics)
- ✅ Data Quality scoring (citation diversity)
- ✅ Overall score calculation with weighted average
- ✅ Status determination (critical/needsImprovement/good/excellent)
- ✅ Dashboard visualization with score breakdown

**Stub Services (Week 5-10)**:
- ⏳ Content Readiness: Returns neutral score (50) until web crawler implemented
- ⏳ AI Optimization: Returns neutral score (50) until LLM evaluation implemented

---

## Competitive Benchmarking

**Feature Status**: ✅ Live (Feature 2, Week 3)

The **Competitive Benchmarking** feature provides comprehensive analysis of your brand's performance against competitors in AI-generated answers, enabling data-driven strategic decisions.

### What It Includes

**Market Position Analysis**:
- **Rank**: Your position among all analyzed brands (#1 of N)
- **Percentile**: Statistical ranking (0-100th percentile)
- **Share of Voice**: Your percentage of total citations across all brands
- **Market Concentration (HHI)**: Herfindahl-Hirschman Index measuring market competitiveness

**Competitor Scoring**:
- AEO Readiness Scores for all competitors (same 4-dimension framework)
- Citation counts and mention frequency
- Visibility, Content Readiness, Data Quality, AI Optimization scores
- Status ratings (critical/needsImprovement/good/excellent)

**Gap Analysis**:
- **Gap to Leader**: Points difference to #1 competitor
- **Gap to Industry Average**: Distance from mean performance
- **Gap to Top 3 Average**: Benchmark against top performers
- Strategic recommendations based on gaps

### How It Works

The competitive benchmark calculates AEO scores for each competitor based on their citations in your query results:

1. **Data Collection**: Analyzes citations from all completed queries
2. **Competitor Scoring**: Calculates AEO scores for each competitor domain
3. **Market Metrics**: Computes share of voice, HHI, and rankings
4. **Gap Analysis**: Identifies strategic opportunities vs. competitors

### Usage

**Dashboard Access**:
```
Navigate to: Dashboard > Assessments
```

The competitive benchmark appears automatically below your AEO Score when:
- Organization has a primary domain configured (`your_domain`)
- Competitor relationships are defined in the database
- Minimum 5 completed queries exist

**Database Setup**:
```sql
-- Set organization domain
UPDATE organizations
SET your_domain = 'example.com'
WHERE id = 'your-org-id';

-- Add competitors
INSERT INTO competitor_relationships (primary_domain, competitor_domain, relationship_type)
VALUES
  ('example.com', 'competitor1.com', 'direct'),
  ('example.com', 'competitor2.com', 'direct'),
  ('example.com', 'competitor3.com', 'monitored');
```

**Programmatic Access**:
```typescript
import { calculateCompetitiveBenchmark } from '@/lib/services/competitive-analysis-service';

const benchmark = await calculateCompetitiveBenchmark({
  organizationId: 'org-id',
  organizationDomain: 'example.com',
  competitorDomains: ['competitor1.com', 'competitor2.com'],
  dateRangeDays: 90, // optional, default 90
});

// Access results
console.log(benchmark.marketPosition.rank); // e.g., 2
console.log(benchmark.shareOfVoice.mentionShare); // e.g., 25.5%
console.log(benchmark.gapAnalysis.gapToLeader); // e.g., 15 points
```

### Key Metrics Explained

**Herfindahl-Hirschman Index (HHI)**:
- **0-1,500**: Highly competitive market (citations distributed evenly)
- **1,500-2,500**: Moderately competitive (some brands dominate)
- **2,500-10,000**: Concentrated market (few brands control citations)

**Share of Voice**:
- Your citations / Total citations × 100%
- Example: 15 of 60 citations = 25% share of voice

**Gap Analysis**:
- Positive gaps indicate competitors ahead of you
- Negative gaps indicate you're ahead
- Zero gap to leader means you're #1

### Requirements

- Minimum 5 completed queries in date range
- Organization must have `your_domain` configured
- At least one competitor defined in `competitor_relationships`

### Week 3 Features

**What's Available Now**:
- ✅ Full competitive score calculation for all competitors
- ✅ Share of voice with citation counts
- ✅ Market position (rank, percentile)
- ✅ Gap analysis (leader, average, top 3)
- ✅ HHI market concentration metric
- ✅ Competitive landscape visualization
- ✅ Domain normalization (handles www., https://, etc.)

**Limitations**:
- Competitors analyzed based on citations in your queries only
- Content Readiness and AI Optimization use stub scores (50) for competitors
- Historical trending not yet implemented (coming Week 11)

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

**Security & Multi-Tenancy**:
- **Authentication**: Supabase Auth with SSR support
- **Multi-Organization**: Complete data isolation via Row Level Security
- **Role-Based Access**: Admin, Editor, Analyst, Viewer roles
- **API Key Management**: Encrypted per-organization API key storage
- **Team Management**: Invite users, manage permissions, track activity

---

## Authentication & Team Management

### Multi-Tenant Architecture

The platform supports **multiple organizations** with complete data isolation:

- **Organizations**: Each team/company gets isolated workspace
- **Team Members**: Invite users with specific roles and permissions
- **Data Isolation**: Row Level Security ensures no cross-org data leakage
- **API Keys**: Each organization manages their own encrypted LLM provider keys

### User Roles & Permissions

| Role | Description | Permissions |
|------|-------------|-------------|
| **Admin** | Full control | Manage team, API keys, org settings, run queries, view all analytics |
| **Editor** | Content management | Manage API keys, run queries, create content, view analytics |
| **Analyst** | Read-write queries | Run queries, view analytics, export data |
| **Viewer** | Read-only access | View analytics and reports only |

### Getting Started as Organization Admin

1. **Sign Up**: Create account at `/signup`
2. **Organization Setup**: Auto-created on first login
3. **Configure API Keys**: Settings → API Keys (add provider keys)
4. **Invite Team**: Settings → Team → Invite User
5. **Set Budgets**: Settings → Budgets (optional cost controls)

### Team Management

**Invite Members**:
- Navigate to Settings → Team
- Click "Invite User"
- Enter email and select role
- Share invitation link (email delivery coming soon)

**Manage Roles**:
- Admins can change member roles
- Role changes take effect immediately
- Prevents self-demotion from admin

**API Key Management**:
- Settings → API Keys
- Add keys for: Anthropic (Claude), OpenAI (GPT-4), Google (Gemini), Perplexity
- Keys encrypted with AES-256-GCM per organization
- Fallback to environment variables if no org-specific key

### Security Features

- **Row Level Security (RLS)**: Database-level data isolation
- **Encrypted API Keys**: AES-256-GCM encryption per org
- **Session Security**: HTTP-only cookies, automatic refresh
- **Middleware Protection**: All dashboard routes require authentication
- **Audit Trails**: Track who created/invited/modified resources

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
cd clear-cite

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your API keys and Supabase credentials
```

### Environment Variables

```bash
# Supabase (Required)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# API Key Encryption (Required)
# Generate with: openssl rand -base64 32
API_KEY_ENCRYPTION_SECRET=your_random_32_byte_secret

# LLM Provider API Keys (Optional - can be set per-org in Settings)
# These act as fallbacks if no organization-specific keys are configured
ANTHROPIC_API_KEY=your_anthropic_key      # For Claude
OPENAI_API_KEY=your_openai_key            # For GPT-4
GOOGLE_API_KEY=your_google_ai_key         # For Gemini
PERPLEXITY_API_KEY=your_perplexity_key    # For Perplexity
```

**Note**: Organizations can configure their own API keys in Settings → API Keys. Environment variable keys are used as fallbacks.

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

- **Main Application**: https://clear-cite.vercel.app
- **Documentation**: https://clear-cite-docs.vercel.app

---

## Documentation

### For End Users

**📚 Complete Documentation Site**: https://clear-cite-docs.vercel.app

- **[Getting Started](https://clear-cite-docs.vercel.app/docs/getting-started/installation)** - Installation, configuration, quick start
- **[User Guide](https://clear-cite-docs.vercel.app/docs/user-guide/dashboard)** - Feature-by-feature guides
- **[Concepts](https://clear-cite-docs.vercel.app/docs/concepts/aeo-geo)** - Answer Engine Optimization fundamentals and strategies
- **[Workflows](https://clear-cite-docs.vercel.app/docs/workflows/query-discovery)** - Step-by-step workflows

### For Developers

**📂 Documentation Directory**: `docs/`

**Architecture & Design**:
- **[Architecture Overview](./docs/architecture/ARCHITECTURE.md)** - System design and data models
- **[Architecture Enhancements](./docs/architecture/ARCHITECTURE_ENHANCEMENT.md)** - Recent improvements

**Development Guides**:
- **[Developer Guide](./docs/development/DEVELOPER_GUIDE.md)** - Setup, workflows, and conventions
- **[Contributing](./CONTRIBUTING.md)** - How to contribute to the project
- **[Code Review Checklist](./docs/development/CODE_REVIEW_CHECKLIST.md)** - Quality standards

**Deployment**:
- **[Deployment Guide](./docs/deployment/DEPLOYMENT_GUIDE.md)** - Production deployment
- **[Deployment Checklist](./docs/deployment/DEPLOYMENT_CHECKLIST.md)** - Pre-deployment verification
- **[Monitoring Setup](./docs/deployment/MONITORING_SETUP.md)** - Observability and alerts

**Features**:
- **[Scheduled Reports](./docs/features/SCHEDULED_REPORTS.md)** - Automated reporting system
- **[Phase 18 Summary](./docs/features/PHASE_18_SUMMARY.md)** - Latest feature details
- **[Admin Features](./docs/features/ADMIN_FEATURES_SPEC.md)** - Administrative capabilities

**Project Management**:
- **[Current Status](./docs/project-management/CURRENT_STATUS.md)** - Project health and metrics
- **[Development Milestones](./docs/project-management/DEVELOPMENT_MILESTONES.md)** - Complete history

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

We welcome contributions! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for:
- Development workflow
- Code standards
- Testing requirements
- Pull request process
- Documentation guidelines

---

## License

Proprietary - Internal Development

---

**Built with Intent-Driven Engineering**
**Solo Developer + AI Agents**
