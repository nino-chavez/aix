# AIQ Documentation

**Complete documentation for the AIQ (Answer Intelligence Quotient) platform.**

---

## 📚 Documentation Structure

### Quick Navigation

- **[Strategy Documentation](./strategy/)** - Executive strategy, sales enablement, GTM materials
- **[Developer Guides](./guides/)** - Technical guides and architecture
- **[Setup Guides](./setup/)** - Deployment and configuration
- **[Public Documentation](../documentation/docs/)** - User-facing Docusaurus site

---

## 🎯 Strategy Documentation

The strategy documentation is **well-organized and production-ready**. All content displayed in the `/strategy` route is documented in markdown files.

**Entry Point:** [Strategy Kit Elevator Pitch](./strategy/00_STRATEGY_KIT_ELEVATOR_PITCH.md)  
**Navigation:** [Complete Strategy Index](./strategy/INDEX.md)

### Strategy Route Mapping

The `/strategy` route displays 11 slides that correspond to markdown documentation:

| Slide | Component | Markdown Document |
|-------|-----------|-------------------|
| 1. Elevator Pitch | `01-elevator-pitch.tsx` | `00_STRATEGY_KIT_ELEVATOR_PITCH.md` |
| 2. The Problem | `02-the-problem.tsx` | `02_STRATEGIC_OVERVIEW.md` |
| 3. The Opportunity | `03-the-opportunity.tsx` | `03_EXECUTIVE_BRIEFING.md` |
| 4. Secret Weapon | `04-secret-weapon.tsx` | `04_COMPETITIVE_INTELLIGENCE.md` |
| 5. Competitive Advantage | `05-competitive-advantage.tsx` | `04_COMPETITIVE_INTELLIGENCE.md` |
| 6. Business Case | `06-business-case.tsx` | `03_EXECUTIVE_BRIEFING.md` |
| 7. Service Offering | `07-service-offering.tsx` | `06_SERVICE_FRAMEWORK.md` |
| 8. Launch Plan | `08-launch-plan.tsx` | `09_PLATFORM_ROADMAP.md` |
| 9. Success Metrics | `09-success-metrics.tsx` | `12_SUCCESS_CRITERIA.md` |
| 10. The Ask | `10-the-ask.tsx` | `05_SALES_PLAYBOOK.md` |
| 11. Next Steps | `11-next-steps.tsx` | `INDEX.md` |

**Status:** ✅ All strategy route content is properly documented in markdown files.

---

## 📖 Developer Documentation

### Architecture
- **[Architecture Overview](./architecture/README.md)** - Complete system architecture
  - [ARCHITECTURE.md](./architecture/ARCHITECTURE.md) - Core architecture guide
  - [ARCHITECTURE_ENHANCEMENT.md](./architecture/ARCHITECTURE_ENHANCEMENT.md) - Enhancement plans
  - [ARCHITECTURE_FIX.md](./architecture/ARCHITECTURE_FIX.md) - Architecture fixes

### API Documentation
- **[API Reference](./api/README.md)** - Complete API endpoint documentation
  - All 50+ API routes documented
  - Request/response formats
  - Authentication requirements
  - Examples for each endpoint

### Deployment
- **[Deployment Guide](./deployment/DEPLOYMENT_GUIDE.md)** - Production deployment
- [Deployment Checklist](./deployment/DEPLOYMENT_CHECKLIST.md)
- [Supabase Setup](./deployment/SUPABASE_SETUP.md)
- [Monitoring Setup](./deployment/MONITORING_SETUP.md)
- [Documentation Deployment](./deployment/DOCUMENTATION_DEPLOYMENT.md)

### Development
- **[Developer Guide](./development/DEVELOPER_GUIDE.md)** - Development workflows
- [Code Review Checklist](./development/CODE_REVIEW_CHECKLIST.md)
- [Testing Checklist](./development/TESTING_CHECKLIST.md)
- [Performance Optimization](./development/PERFORMANCE_OPTIMIZATION.md)

### Architecture Decision Records
- **[ADRs](./decisions/)** - Architecture Decision Records
  - [ADR-001: Realtime Query Status Updates](./decisions/ADR-001-realtime-query-status-updates.md)

### Guides
- [Async Batch Architecture](./guides/async-batch-architecture.md)
- [Model Configuration](./guides/model-configuration.md)
- [Cleanup Seed Data](./guides/cleanup-seed-data.md)

### Setup
- [Vercel Deployment Guide](./setup/vercel-deployment-guide.md)
- [Google OAuth Setup](./setup/google-oauth-setup.md)
- [Google OAuth Quickstart](./setup/google-oauth-quickstart.md)

---

## 🌐 Public Documentation

User-facing documentation is available in the [Docusaurus site](../documentation/docs/):

- **Getting Started** - Installation, configuration, quick-start
- **User Guide** - Feature documentation for all platform features
- **Concepts** - AEO/GEO concepts and terminology
- **Workflows** - End-to-end workflow guides
- **Developer Guide** - API documentation
- **Troubleshooting** - FAQ and common issues

**Live Site:** https://aiq.signalx.studio/docs

---

## 📊 Documentation Status

### Audit Report

See [DOCUMENTATION_AUDIT_REPORT.md](./DOCUMENTATION_AUDIT_REPORT.md) for:
- Complete file inventory
- Issue identification
- Reorganization recommendations
- Quality assessment

### Manifest

Documentation changes are tracked in [manifest.json](./manifest.json).

---

## 🔄 Maintenance

This documentation is maintained according to the [Documentation Maintenance Plan](../AGENTS/prompts/doc-generation.md).

**Last Updated:** 2025-01-09  
**Audit Status:** ✅ Complete

---

## 📝 Contributing

When adding or updating documentation:

1. Follow naming conventions:
   - Use kebab-case for new files: `my-new-guide.md`
   - Keep UPPERCASE for strategy docs: `00_STRATEGY_KIT.md`
2. Update `manifest.json` with new files
3. Add cross-references where appropriate
4. Update this README if adding new sections

See [CONTRIBUTING.md](../CONTRIBUTING.md) for full guidelines.

