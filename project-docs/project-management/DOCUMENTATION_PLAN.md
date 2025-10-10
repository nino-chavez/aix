# AEO/GEO Analytics - Documentation Plan

## Overview
Create comprehensive end-user documentation using Docusaurus to help users understand, install, configure, and use the AEO/GEO Analytics platform.

---

## Docusaurus Setup

### Installation Steps
```bash
# Create docs directory
npx create-docusaurus@latest docs classic

# Install dependencies
cd docs
npm install

# Development server
npm start

# Production build
npm run build
```

### Configuration
- **Site Title**: AEO/GEO Analytics Documentation
- **Tagline**: Citation Analysis and Query Discovery for Answer Engine Optimization
- **URL**: TBD (Vercel deployment)
- **Base URL**: /docs/
- **Theme**: Classic (default Docusaurus theme)
- **Colors**: Match main app (Tailwind theme)

---

## Documentation Structure

### 1. Getting Started
**Path**: `/docs/getting-started/`

#### 1.1 Introduction
**File**: `introduction.md`
- What is AEO/GEO Analytics?
- Key features overview
- Who should use this platform?
- Use cases and benefits

#### 1.2 Installation
**File**: `installation.md`
- Prerequisites (Node.js, npm, Supabase account)
- Clone repository
- Install dependencies
- Environment variable setup
- Database migration
- Local development server

#### 1.3 Configuration
**File**: `configuration.md`
- Environment variables reference
- LLM provider API keys
  - Claude (Anthropic)
  - GPT-4 (OpenAI)
  - Gemini (Google AI)
  - Perplexity
- Supabase configuration
- Deployment settings

#### 1.4 Quick Start
**File**: `quick-start.md`
- 5-minute tutorial
- Execute your first query
- View analytics
- Generate queries with AI
- Save and reuse query sets

---

### 2. User Guide
**Path**: `/docs/user-guide/`

#### 2.1 Dashboard Overview
**File**: `dashboard.md`
- Navigation structure
- Page descriptions
- Analytics | Generate | Library | Execute

#### 2.2 Query Generation
**File**: `query-generation.md`
- Using AI to generate queries
- Industry selection
- Persona targeting
- Buyer journey stages
- Query count configuration
- Reviewing generated queries
- Saving query sets
- Export options

#### 2.3 Query Library
**File**: `query-library.md`
- Browsing query sets
- Filtering and search
- Viewing query details
- Tag organization
- Editing query sets
- Deleting query sets
- Execution tracking

#### 2.4 Query Execution
**File**: `query-execution.md`
- Single vs batch execution
- Provider selection
- Loading query sets from library
- Monitoring execution progress
- Understanding results
- Cost estimation
- Execution history

#### 2.5 Analytics
**File**: `analytics.md`
- Overview metrics
- Citation analysis
- Domain tracking
- Provider comparison
- Query history
- Exporting data
- Interpreting insights

---

### 3. Concepts
**Path**: `/docs/concepts/`

#### 3.1 AEO & GEO Explained
**File**: `aeo-geo.md`
- Answer Engine Optimization (AEO)
- Generative Engine Optimization (GEO)
- Why it matters
- Pre-brand awareness search patterns
- Citation importance

#### 3.2 Query Types
**File**: `query-types.md`
- Problem-focused queries
- Buyer journey stages (awareness, consideration, decision)
- Personas (consumer, professional, beginner)
- Query categories (how-to, comparison, problem-solving, educational)

#### 3.3 Citation Tracking
**File**: `citation-tracking.md`
- What are citations?
- How citations are extracted
- Domain-level tracking
- Citation patterns
- Competitive analysis

#### 3.4 LLM Providers
**File**: `llm-providers.md`
- Claude (Anthropic)
- GPT-4 (OpenAI)
- Gemini (Google AI)
- Perplexity
- Provider comparison
- When to use each provider

---

### 4. Workflows
**Path**: `/docs/workflows/`

#### 4.1 Complete Query Discovery Workflow
**File**: `query-discovery.md`
- Step-by-step walkthrough
- Generate → Save → Execute → Analyze
- Screenshots and examples
- Best practices

#### 4.2 Competitive Analysis
**File**: `competitive-analysis.md`
- Identifying competitor citations
- Market share analysis
- Opportunity identification
- Citation gap analysis

#### 4.3 Content Strategy
**File**: `content-strategy.md`
- Using insights for content creation
- Identifying citation opportunities
- Optimizing for LLM citations
- Measuring success

---

### 5. API Reference
**Path**: `/docs/api/`

#### 5.1 Server Actions
**File**: `server-actions.md`
- `generateQueries()` - Query generation
- `saveQuerySet()` - Save to library
- `getQuerySets()` - Fetch query sets
- `executeQuery()` - Single execution
- `executeBatch()` - Batch execution
- `getAnalytics()` - Fetch analytics

#### 5.2 Types & Interfaces
**File**: `types.md`
- `QueryGenerationRequest`
- `GeneratedQuery`
- `QuerySet`
- `SavedQuery`
- `LLMProvider`
- `CitationData`

#### 5.3 Database Schema
**File**: `database-schema.md`
- Tables overview
- `llm_queries`
- `llm_responses`
- `citations`
- `domains`
- `query_sets`
- `saved_queries`
- `query_set_tags`
- Relationships and indexes

---

### 6. Architecture
**Path**: `/docs/architecture/`

#### 6.1 System Overview
**File**: `overview.md`
- High-level architecture diagram
- Frontend (Next.js)
- Backend (Server Actions)
- Database (Supabase)
- LLM integrations

#### 6.2 Technology Stack
**File**: `tech-stack.md`
- Next.js 15 App Router
- TypeScript
- Tailwind CSS + Shadcn/UI
- Supabase (PostgreSQL)
- LLM provider APIs

#### 6.3 Data Flow
**File**: `data-flow.md`
- Query execution flow
- Citation extraction process
- Data persistence
- Analytics aggregation

#### 6.4 Security
**File**: `security.md`
- Row Level Security (RLS)
- API key management
- Environment variables
- Public read access
- Future: Authentication

---

### 7. Deployment
**Path**: `/docs/deployment/`

#### 7.1 Vercel Deployment
**File**: `vercel.md`
- Connecting GitHub repository
- Environment variable configuration
- Build settings
- Custom domains
- Monitoring and logs

#### 7.2 Supabase Setup
**File**: `supabase.md`
- Creating a project
- Running migrations
- Configuring RLS policies
- Connection string setup
- Database backups

#### 7.3 Environment Variables
**File**: `environment-variables.md`
- Required variables
- Optional variables
- Security best practices
- Local vs production

---

### 8. Troubleshooting
**Path**: `/docs/troubleshooting/`

#### 8.1 Common Issues
**File**: `common-issues.md`
- API key errors
- Database connection issues
- Build failures
- Environment variable problems
- RLS policy issues

#### 8.2 FAQ
**File**: `faq.md`
- How much does it cost to run queries?
- Which LLM provider should I use?
- How do I export my data?
- Can I use this for commercial purposes?
- How do I contribute?

#### 8.3 Getting Help
**File**: `getting-help.md`
- GitHub Issues
- Community support
- Feature requests
- Bug reports

---

### 9. Contributing
**Path**: `/docs/contributing/`

#### 9.1 Development Guide
**File**: `development.md`
- Setting up local environment
- Code structure
- Coding standards
- TypeScript conventions
- Component patterns

#### 9.2 Pull Request Process
**File**: `pull-requests.md`
- Forking the repository
- Creating feature branches
- Commit message conventions
- Testing requirements
- Code review process

#### 9.3 Feature Roadmap
**File**: `roadmap.md`
- Planned features
- Community wishlist
- Contribution opportunities

---

### 10. Changelog
**Path**: `/docs/changelog/`

#### 10.1 Version History
**File**: `versions.md`
- Phase 9: Query Discovery & Library System
- Phase 8: Query Execution System
- Phase 7: Analytics Dashboard
- Phase 6: LLM Provider Integration
- Earlier phases

---

## Visual Assets

### Screenshots Needed
1. Dashboard overview
2. Query generation form
3. Generated queries preview
4. Query library grid
5. Query set detail table
6. Execute page (single mode)
7. Execute page (batch mode with query set loaded)
8. Analytics overview
9. Domain detail page
10. Provider comparison

### Diagrams Needed
1. System architecture diagram
2. Query execution flow
3. Data flow diagram
4. Citation extraction process
5. Complete workflow diagram

### Videos/GIFs Needed
1. Complete workflow walkthrough (Generate → Save → Execute → Analyze)
2. Query generation demo
3. Batch execution demo
4. Analytics exploration

---

## Docusaurus Features to Use

### Sidebar
- Auto-generated from directory structure
- Collapsible categories
- Active page highlighting

### Search
- Algolia DocSearch integration
- Full-text search across all docs

### Code Blocks
- Syntax highlighting
- Copy button
- Line highlighting
- File names

### Admonitions
- Tips, warnings, notes, info boxes
- Example usage in troubleshooting

### Tabs
- Multiple code examples (TypeScript, JavaScript)
- Provider-specific instructions

### Versioning
- Document different releases
- Version dropdown

### Dark Mode
- Theme toggle
- Respect system preference

---

## Documentation Best Practices

### Writing Style
- Clear and concise
- Active voice
- User-focused (not developer-focused)
- Step-by-step instructions
- Screenshots for complex steps
- Code examples with context

### Structure
- Progressive disclosure (beginner → advanced)
- Logical grouping
- Consistent formatting
- Cross-references between docs
- Table of contents for long pages

### Maintenance
- Keep in sync with code changes
- Update screenshots when UI changes
- Review for accuracy quarterly
- Track outdated content

---

## Implementation Plan

### Phase 1: Setup (1-2 hours)
1. Install Docusaurus in `/docs` directory
2. Configure site metadata
3. Set up navigation structure
4. Create folder hierarchy
5. Configure theme colors

### Phase 2: Core Documentation (4-6 hours)
1. Getting Started section (Introduction, Installation, Quick Start)
2. User Guide section (all 5 pages)
3. Concepts section (4 pages)
4. Create initial screenshots

### Phase 3: Technical Documentation (3-4 hours)
1. API Reference section
2. Architecture section
3. Database schema documentation
4. Code examples

### Phase 4: Deployment & Support (2-3 hours)
1. Deployment guides
2. Troubleshooting section
3. FAQ
4. Contributing guide

### Phase 5: Visual Assets (2-3 hours)
1. Create architecture diagrams
2. Record demo videos/GIFs
3. Take comprehensive screenshots
4. Add to documentation

### Phase 6: Polish & Deploy (1-2 hours)
1. Review all content
2. Add cross-references
3. Set up search
4. Deploy to Vercel
5. Add to main app navigation

**Total Estimated Time**: 13-20 hours

---

## Integration with Main App

### Navigation Link
Add documentation link to dashboard layout:
```tsx
<Link href="/docs" target="_blank">
  <Button variant="ghost" size="sm">
    <BookOpen className="h-4 w-4 mr-2" />
    Documentation
  </Button>
</Link>
```

### In-App Help
- Add "?" icons with tooltips linking to relevant docs
- Context-sensitive help in each section
- "Learn more" links in info cards

### Deployment
- Deploy Docusaurus separately on Vercel
- Custom subdomain: `docs.aeo-geo.app`
- Link from main app header

---

## Success Metrics

### Documentation Quality
- [ ] All features documented
- [ ] Screenshots for all major pages
- [ ] Code examples tested
- [ ] Zero broken links
- [ ] Search functionality working

### User Adoption
- Track documentation page views
- Monitor time on page
- Collect user feedback
- Identify most-visited pages
- Update based on usage patterns

---

**Next Action**: Initialize Docusaurus in `/docs` directory and begin Phase 1 setup.
