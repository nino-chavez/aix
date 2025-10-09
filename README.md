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

### Core Capabilities

#### 1. Query Generation Engine
- **Input**: Stakeholder persona (CTO, CFO, HR Director) + business context (GenAI transformation, supply chain optimization)
- **Output**: 20+ unbranded queries focused on problems, not solutions
- **Intelligence**: Journey stage awareness (problem identification → solution research → vendor comparison)

#### 2. Multi-LLM Testing Pipeline
- **Coverage**: Claude (Anthropic), Gemini (Google), GPT-4 (OpenAI), Perplexity AI
- **Execution**: Batch API processing for cost efficiency (<$1 per 1000 queries)
- **Capture**: Response text, citations, source attribution, competitive mentions

#### 3. LLM-as-a-Judge Evaluation
- **Framework**: G-Eval with Chain-of-Thought reasoning
- **Metrics**:
  - **Citation Visibility**: Is your brand mentioned? (binary)
  - **Attributed Authority**: Is your content cited as primary source? (0-10 score)
  - **Narrative Alignment**: Does response reflect accurate positioning? (0-10 score)
  - **Competitive Presence**: Which competitors appear? How strongly?
- **Accuracy**: 95%+ agreement with human evaluators (golden dataset validation)

#### 4. Intelligence Dashboard
- **Query Gap Analysis**: Queries where brand is absent (prioritized opportunities)
- **Citation Opportunity Matrix**: Query × LLM grid showing citation strength
- **Competitive Intelligence**: Heatmap of competitor citations by query type
- **Content Strategy Recommendations**: Data-driven guidance for content creation

### Target Users

**Primary**: Brand strategists, CMOs, marketing directors at consulting firms, enterprise service providers, B2B SaaS companies

**Use Cases**:
- **Pre-launch**: Validate content strategy before brand awareness campaigns
- **Competitive Analysis**: Understand where competitors dominate AI-generated answers
- **Content Optimization**: Identify high-value content gaps to close
- **Performance Tracking**: Monitor citation visibility over time as content improves

### Technical Foundation

**Built With**:
- **Next.js 15**: React framework with server-side rendering and API routes
- **TypeScript**: Strict type safety for reliability
- **PostgreSQL + pgvector**: Semantic search and query similarity analysis
- **LLM APIs**: Claude (Anthropic), Gemini (Google), GPT-4 (OpenAI)
- **Tailwind CSS**: Rapid UI development with design system
- **Jest + Playwright**: Comprehensive testing (90%+ coverage target)

**Deployment**:
- **Frontend**: Vercel (Next.js optimized hosting)
- **Backend**: Next.js API routes (serverless functions)
- **Database**: Supabase (PostgreSQL managed hosting) or self-hosted
- **Cost**: ~$100-200/month for 1000 queries/month (mostly free tier usage)

### Development Approach

This project is built using **Intent-Driven Engineering** with LLM agents:

- **3-Gate Workflow**: Strategic approval → Autonomous execution → Validation review
- **Autonomous AI Development**: 6-8 hour unattended implementation cycles
- **Human Oversight**: Strategic decisions only (not tactical execution)
- **Quality Assurance**: 4-layer validation framework with auto-rollback

See `.agent-os/instructions/core/development-protocol.md` for complete methodology.

---

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add your API keys: ANTHROPIC_API_KEY, GOOGLE_AI_API_KEY, OPENAI_API_KEY

# Run development server
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## Project Status

**Current Phase**: Phase 12 - UI/UX Design Transformation
**Version**: 0.2.0 (Beta)
**Last Updated**: 2025-10-08

### Live Deployments
- **Main Application**: https://aeo-geo-app.vercel.app
- **Documentation**: https://aeo-geo-docs.vercel.app

### Recent Milestones
- ✅ Phase 10: End-User Documentation & Deployment (9,953 lines, 16 guides)
- ✅ Phase 11: Documentation Integration (navbar links, help cards)
- 🚧 Phase 12: UI/UX Design Transformation (design system, mobile-first, dark mode)

See `DEVELOPMENT_MILESTONES.md` for complete development history.

---

## Documentation

### End-User Documentation
**📚 Complete Documentation Site**: https://aeo-geo-docs.vercel.app

- **[Getting Started](https://aeo-geo-docs.vercel.app/docs/getting-started/installation)** - Installation, configuration, quick start
- **[User Guide](https://aeo-geo-docs.vercel.app/docs/user-guide/dashboard)** - Feature-by-feature guides
- **[Concepts](https://aeo-geo-docs.vercel.app/docs/concepts/aeo-geo)** - AEO/GEO fundamentals and strategies
- **[Workflows](https://aeo-geo-docs.vercel.app/docs/workflows/query-discovery)** - Step-by-step workflows for common tasks

### Developer Documentation
- **Architecture**: `docs/architecture.md`
- **API Reference**: `docs/api/`
- **Service Layer**: `docs/services/`
- **Development Protocol**: `.agent-os/instructions/core/development-protocol.md`
- **Specifications**: `.agent-os/specs/` (Gherkin test specifications)
- **Deployment Guide**: `DEPLOYMENT_GUIDE.md`
- **Development Milestones**: `DEVELOPMENT_MILESTONES.md`

### Design Documentation
- **Design Transformation Guide**: `DESIGN_TRANSFORMATION_GUIDE.md` - Comprehensive UI/UX strategy based on industry leaders (Peec.ai, Profound.ai)
- **Implementation Starter**: `DESIGN_IMPLEMENTATION_STARTER.md` - Step-by-step guide to implement the new design system

---

## License

Proprietary - Internal Development

---

**Built with Intent-Driven Engineering by Solo Developer + AI Agents**
