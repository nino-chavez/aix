# Clear Cite Rebranding Report

**Date:** 2025-10-10
**Total References Found:** 115 occurrences of "AEO/GEO" or "AEO GEO" brand usage

## Executive Summary

This report documents all instances where "AEO/GEO" or "AEO GEO" is used as a brand/app name that should be replaced with "Clear Cite". The audit identified 115 total references across application code, documentation, and configuration files.

**Important Distinction:**
- **Brand Usage** (should be replaced): References to "AEO/GEO Analytics" or "AEO/GEO Platform" as the application name
- **Educational Content** (should remain): References explaining AEO/GEO concepts, strategies, and methodologies

---

## Priority 1: User-Facing Brand References (HIGH PRIORITY)

These appear directly to users and should be updated immediately.

### Page Titles & Metadata

**App Pages (12 files):**

1. `app/layout.tsx:7`
   ```typescript
   title: 'AEO/GEO Query Discovery',
   ```
   → **Replace with:** `'Clear Cite'`

2. `app/onboarding/page.tsx:70`
   ```typescript
   <h1 className="text-3xl font-bold mb-2">Welcome to AEO/GEO Analytics!</h1>
   ```
   → **Replace with:** `Welcome to Clear Cite!`

3. `app/(auth)/layout.tsx:16`
   ```typescript
   AEO/GEO Analytics
   ```
   → **Replace with:** `Clear Cite`

4. `app/(auth)/login/page.tsx:5-6`
   ```typescript
   title: 'Sign In | AEO/GEO Analytics',
   description: 'Sign in to your AEO/GEO Analytics account',
   ```
   → **Replace with:** `'Sign In | Clear Cite'` and `'Sign in to your Clear Cite account'`

5. `app/(auth)/signup/page.tsx:4-5`
   ```typescript
   title: 'Sign Up | AEO/GEO Analytics',
   description: 'Create your AEO/GEO Analytics account',
   ```
   → **Replace with:** `'Sign Up | Clear Cite'` and `'Create your Clear Cite account'`

6. `app/dashboard/generate/page.tsx:14`
   ```typescript
   title: 'Generate Queries | AEO GEO Analytics',
   ```
   → **Replace with:** `'Generate Queries | Clear Cite'`

7. `app/dashboard/execute/page.tsx:15`
   ```typescript
   title: 'Execute Query | AEO GEO Analytics',
   ```
   → **Replace with:** `'Execute Query | Clear Cite'`

8. `app/dashboard/library/page.tsx:17`
   ```typescript
   title: 'Query Library | AEO GEO Analytics',
   ```
   → **Replace with:** `'Query Library | Clear Cite'`

9. `app/dashboard/library/[id]/page.tsx:19`
   ```typescript
   title: 'Query Set Details | AEO GEO Analytics',
   ```
   → **Replace with:** `'Query Set Details | Clear Cite'`

10. `app/dashboard/brands/page.tsx:17`
    ```typescript
    title: 'Brand Intelligence | AEO/GEO Platform',
    ```
    → **Replace with:** `'Brand Intelligence | Clear Cite'`

11. `app/dashboard/prompts/page.tsx:25`
    ```typescript
    title: 'Prompt Library | AEO/GEO Platform',
    ```
    → **Replace with:** `'Prompt Library | Clear Cite'`

12. `app/dashboard/prompts/[templateId]/page.tsx:38`
    ```typescript
    title: 'Template Details | AEO/GEO Platform',
    ```
    → **Replace with:** `'Template Details | Clear Cite'`

**Settings Pages (5 files):**

13. `app/dashboard/settings/layout.tsx:4`
    ```typescript
    title: 'Settings | AEO/GEO Analytics',
    ```
    → **Replace with:** `'Settings | Clear Cite'`

14. `app/dashboard/settings/api-keys/page.tsx:7`
    ```typescript
    title: 'API Keys | AEO/GEO Analytics',
    ```
    → **Replace with:** `'API Keys | Clear Cite'`

15. `app/dashboard/settings/team/page.tsx:9`
    ```typescript
    title: 'Team Settings | AEO/GEO Analytics',
    ```
    → **Replace with:** `'Team Settings | Clear Cite'`

16. `app/dashboard/settings/organization/page.tsx:6`
    ```typescript
    title: 'Organization Settings | AEO/GEO Analytics',
    ```
    → **Replace with:** `'Organization Settings | Clear Cite'`

17. `app/dashboard/settings/budgets/page.tsx:7`
    ```typescript
    title: 'Budget Settings | AEO/GEO Analytics',
    ```
    → **Replace with:** `'Budget Settings | Clear Cite'`

**Prompt & Test Pages (2 files):**

18. `app/dashboard/prompts/tests/page.tsx:25`
    ```typescript
    title: 'A/B Tests | AEO/GEO Platform',
    ```
    → **Replace with:** `'A/B Tests | Clear Cite'`

19. `app/dashboard/prompts/tests/[testId]/page.tsx:40`
    ```typescript
    title: 'Test Details | AEO/GEO Platform',
    ```
    → **Replace with:** `'Test Details | Clear Cite'`

### UI Text Content

20. `app/dashboard/execute/page.tsx:35`
    ```typescript
    Run queries across multiple LLM providers to analyze citation patterns and gather AEO/GEO
    ```
    → **Replace with:** `Run queries across multiple LLM providers to analyze citation patterns`

21. `app/dashboard/execute/page.tsx:85`
    ```typescript
    Problem-focused queries work best for AEO/GEO analysis.
    ```
    → **Replace with:** `Problem-focused queries work best for citation analysis.`

### Service Layer

22. `lib/services/report-generator.ts:209`
    ```typescript
    Generated on ${now} by AEO/GEO Analytics Platform
    ```
    → **Replace with:** `Generated on ${now} by Clear Cite`

23. `lib/services/citation-change-alert-service.ts:205`
    ```typescript
    This is an automated alert from the AEO GEO Citation Tracking System
    ```
    → **Replace with:** `This is an automated alert from the Clear Cite Citation Tracking System`

---

## Priority 2: Code Comments & Internal References (MEDIUM PRIORITY)

These are developer-facing and can be updated in a secondary pass.

### Type Definitions

24. `types/index.ts:2`
    ```typescript
    * Core types for AEO/GEO application
    ```
    → **Replace with:** `* Core types for Clear Cite application`

---

## Priority 3: Documentation - Brand References (MEDIUM PRIORITY)

Update brand references in documentation while keeping educational content about AEO/GEO concepts.

### User Documentation

25. `documentation/docs/getting-started/installation.md:3`
    - Multiple references to "AEO/GEO Analytics" as app name
    - Line 28: "Clone the AEO/GEO Analytics repository"
    - Line 62: Project name example
    - Line 151: "You should see the AEO/GEO Analytics dashboard!"
    → **Replace brand references with:** "Clear Cite"

26. `documentation/docs/getting-started/quick-start.md:3`
    - Line 3: "Get up and running with AEO/GEO Analytics"
    - Line 219: "You just completed the full AEO/GEO Analytics workflow"
    - Line 352: "Congratulations! You've completed your first AEO/GEO Analytics workflow"
    → **Replace brand references with:** "Clear Cite"

27. `documentation/docs/getting-started/configuration.md:3`
    - Line 3: "Fine-tune your AEO/GEO Analytics installation"
    - Line 104: "AEO/GEO Analytics uses public read access"
    → **Replace brand references with:** "Clear Cite"

28. `documentation/docs/concepts/citation-tracking.md:3`
    - Line 3: "Understanding how AEO/GEO Analytics extracts..."
    - Line 39: "Full text returned to AEO/GEO Analytics"
    → **Replace brand references with:** "Clear Cite"

29. `documentation/docs/concepts/query-types.md:3-7`
    - References to "AEO/GEO" in context of the platform
    - Line 3: "optimize your content strategy for AEO/GEO"
    - Line 7: "AEO/GEO Analytics classifies queries"
    → **Replace brand references with:** "Clear Cite"

30. `documentation/docs/concepts/llm-providers.md:3-7`
    - Line 3: "integrated into AEO/GEO Analytics"
    - Line 7: "AEO/GEO Analytics supports four leading LLM providers"
    - Line 480: "AEO/GEO Analytics updates automatically"
    → **Replace brand references with:** "Clear Cite"

31. `documentation/docs/workflows/content-strategy.md:3`
    - Line 3: "drives AEO/GEO success"
    → **Replace with:** "drives citation optimization success" or "drives Clear Cite success"

32. `documentation/docs/intro.md:18`
    - Line 18: "## Why AEO/GEO Matters"
    → **Keep as-is** (educational heading about concepts, not brand)

### README

33. `README.md:276`
    ```markdown
    - **[Concepts](https://clear-cite-docs.vercel.app/docs/concepts/aeo-geo)** - AEO/GEO fundamentals and strategies
    ```
    → **Replace with:** "Answer Engine Optimization fundamentals and strategies"

---

## Priority 4: Old Documentation URLs (MEDIUM PRIORITY)

Update outdated documentation URLs.

34. `app/dashboard/analytics/page.tsx:263`
    ```typescript
    href="https://aeo-geo-docs.vercel.app/docs/user-guide/analytics"
    ```
    → **Replace with:** `https://clear-cite.signalx.studio/docs/user-guide/analytics`

35. `app/dashboard/analytics/page.tsx:274`
    ```typescript
    href="https://aeo-geo-docs.vercel.app/docs/workflows/competitive-analysis"
    ```
    → **Replace with:** `https://clear-cite.signalx.studio/docs/workflows/competitive-analysis`

---

## Priority 5: Deployment & Internal Documentation (LOW PRIORITY)

Historical deployment docs and internal guides.

### Deployment Documentation

36-50. Multiple files in `docs/deployment/`:
    - `SUPABASE_SETUP.md` - References to "AEO GEO Analytics App"
    - `DEPLOYMENT_GUIDE.md` - Multiple "aeo-geo" references in git URLs, project names
    - `MONITORING_SETUP.md` - Service names and project references
    - `DOCUMENTATION_DEPLOYMENT.md` - Old repo names and URLs

    → **Decision:** Update project names but keep historical context where needed

### Architecture Documentation

51. `docs/architecture/ARCHITECTURE.md:3`
    ```markdown
    **AEO/GEO Query Discovery & Evaluation Application**
    ```
    → **Replace with:** `**Clear Cite - Citation Analysis and Query Discovery**`

52. `docs/architecture/ARCHITECTURE.md:28`
    - Description of "AEO/GEO application"
    → **Replace with:** "Clear Cite application"

### Phase Documentation

53-60. Files in `docs/phases/`:
    - `00-OVERVIEW.md` - Multiple references to "AEO/GEO Analytics"
    - `PHASES_14_15_COMPLETE.md` - "AEO GEO application" references

    → **Decision:** Update brand references while maintaining technical accuracy

### Feature Documentation

61-65. Files in `docs/features/`:
    - `DESIGN_TRANSFORMATION_GUIDE.md:1` - "AEO/GEO Analytics - Design Transformation Guide"
    - `ACCESSIBILITY_AUDIT.md:5` - "AEO/GEO Analytics Application"

    → **Replace with:** "Clear Cite"

---

## Priority 6: Configuration & Internal Files (LOW PRIORITY)

66. `.claude/README.md:3`
    ```markdown
    This directory contains configuration, guidelines, and decision frameworks for Claude Code assistance on the AEO GEO application.
    ```
    → **Replace with:** "Clear Cite application"

67. `.agent-os/instructions/core/development-protocol.md:1`
    ```markdown
    # AEO/GEO Application Development Protocol
    ```
    → **Replace with:** `# Clear Cite Development Protocol`

68. `.agent-os/instructions/core/development-protocol.md:12`
    - Reference to "AEO/GEO query discovery"
    → **Replace with:** "Clear Cite"

---

## Educational Content - DO NOT CHANGE

The following files contain educational content explaining AEO/GEO concepts and strategies. These should **NOT** be changed as they explain industry terminology, not brand identity.

### Concept Documentation (Keep as-is)

- `documentation/docs/concepts/aeo-geo.md` - **KEEP ALL CONTENT**
  - Explains what AEO/GEO is as an industry concept
  - Educational resource about optimization strategies
  - Line 5: "## The Shift from SEO to AEO/GEO"
  - Line 17: "### Modern AEO/GEO (Answer/Generative Engine Optimization)"
  - Line 344: "Use AEO/GEO Analytics for this!" → **Replace brand only:** "Use Clear Cite for this!"
  - Line 428: "## The Future of AEO/GEO" → **KEEP**
  - Line 519: "**AEO/GEO is**:" → **KEEP**
  - Line 530: "AEO/GEO Analytics platform (you're here!)" → **Replace brand only:** "Clear Cite platform"

### Architecture & Problem Definition

- References to "AEO/GEO Problem" in architecture docs → **KEEP as technical problem description**

---

## Historical & Audit Logs (ARCHIVE - DO NOT CHANGE)

The following files are historical records and should not be modified:

- `.agent-os/logs/CONVERSATION_LOG_2025-10-08_PHASE_12.md`
- `.agent-os/audit-logs/2025-10-07-initial-setup-and-cost-optimization.md`
- `docs/SESSION_SUMMARY_2025_10_09.md`
- `docs/SESSION_SUMMARY_PHASE_19_SPRINTS_1_2.md`

These contain historical context about the project's evolution and should remain unchanged.

---

## Implementation Strategy

### Phase 1: User-Facing (Immediate)
1. Update all page titles and metadata (19 files)
2. Update UI welcome messages and text content (3 locations)
3. Update email/report service branding (2 files)
4. **Total:** ~24 files

### Phase 2: Documentation (Short-term)
1. Update user guide brand references (6 documentation files)
2. Update README and landing page content
3. Update internal documentation URLs
4. **Total:** ~10 files

### Phase 3: Internal (Medium-term)
1. Update code comments and type definitions
2. Update deployment documentation
3. Update architecture and phase documentation
4. **Total:** ~20+ files

### Phase 4: Educational Content Review
1. Review `aeo-geo.md` for brand vs. concept usage
2. Replace only brand references, keep educational content
3. Ensure clear distinction between "Clear Cite" (product) and "AEO/GEO" (industry concept)

---

## Summary Statistics

| Category | Files | Priority | Status |
|----------|-------|----------|--------|
| Page Titles & Metadata | 19 | HIGH | Pending |
| UI Text Content | 4 | HIGH | Pending |
| Documentation Brand Refs | 10 | MEDIUM | Pending |
| Code Comments | 5 | MEDIUM | Pending |
| Deployment Docs | 20+ | LOW | Pending |
| Educational Content | 1 | REVIEW | Needs careful review |
| Historical Logs | 5+ | N/A | Do not change |

**Total User-Facing Changes:** 23 files
**Total Documentation Changes:** 30+ files
**Total Educational Reviews:** 1 file (aeo-geo.md)

---

## Recommended Next Steps

1. **Immediate Action:** Start with Priority 1 (User-Facing) changes
2. **Create PR:** Group Phase 1 changes into a single focused PR
3. **Review Educational Content:** Carefully review `aeo-geo.md` with stakeholders
4. **Documentation Pass:** Update docs after user-facing changes are deployed
5. **Internal Cleanup:** Update internal docs and comments in final pass

---

## Notes

- **Brand vs. Concept:** "Clear Cite" is the product name. "AEO/GEO" remains valid when discussing industry concepts, methodologies, and strategies.
- **Educational Integrity:** Documentation explaining what AEO/GEO means should not be changed, as this is industry terminology.
- **Historical Records:** Conversation logs and audit trails should remain unchanged to preserve project history.
- **URL Updates:** Remember to update hardcoded `aeo-geo-docs.vercel.app` URLs to `clear-cite.signalx.studio/docs`

---

**Report Generated:** 2025-10-10
**Total References Identified:** 115
**Files Requiring Updates:** ~53 files
**Estimated Effort:** 2-3 hours for Priority 1, 4-6 hours for complete rebranding
