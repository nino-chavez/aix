# Phase 21: Prompt Engineering & Testing - Implementation Plan

**Status**: 📋 Planned
**Priority**: 🟠 MEDIUM-HIGH
**Estimated Effort**: 12-15 days
**Dependencies**: Phase 19 (Auth), Phase 20 (Brand Intelligence)

---

## Executive Summary

Phase 21 implements prompt engineering and testing capabilities that promptfoo specializes in. This allows users to systematically optimize their queries, A/B test variations, and generate synthetic test data at scale.

**Core Gap**: No way to test, version, or optimize prompts systematically.

**Solution**: Build prompt library with versioning, A/B testing framework, quality scoring, and synthetic data generation.

---

## Features

### 21.1 Prompt Library & Versioning (5-6 days)
- Save prompt templates with variables
- Version history (v1, v2, v3 branching)
- A/B test framework (compare variants)
- Performance metrics per prompt
- Share prompts with team

### 21.2 Prompt Quality Scoring (3-4 days)
- Pre-execution quality analysis
- Clarity, specificity, citation potential scores
- Claude-powered suggestions
- Cost estimation before execution

### 21.3 Synthetic Test Data Generation (4-5 days)
- Generate queries from seed topics
- Persona-based generation
- Journey stage-specific queries
- Bulk generation (100s in minutes)
- Industry/vertical customization

---

## Database Schema

```sql
-- Prompt templates
CREATE TABLE prompt_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  template TEXT NOT NULL, -- e.g., "What are the best {category} for {use_case}?"
  variables JSONB DEFAULT '[]'::jsonb, -- ['category', 'use_case']
  version INTEGER DEFAULT 1,
  parent_id UUID REFERENCES prompt_templates(id), -- For versioning
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Prompt test runs
CREATE TABLE prompt_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT CHECK (status IN ('draft', 'running', 'completed', 'failed')) DEFAULT 'draft',
  created_by UUID REFERENCES auth.users(id),
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Test variants
CREATE TABLE prompt_test_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES prompt_tests(id) ON DELETE CASCADE,
  prompt_template_id UUID REFERENCES prompt_templates(id),
  variant_name TEXT NOT NULL, -- "Control", "Variant A", "Variant B"
  prompt_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Test results
CREATE TABLE prompt_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES prompt_tests(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES prompt_test_variants(id) ON DELETE CASCADE,
  query_id UUID REFERENCES llm_queries(id),

  -- Metrics
  citation_count INTEGER DEFAULT 0,
  avg_citation_position DECIMAL(4, 2),
  cost DECIMAL(10, 6),
  latency_ms INTEGER,

  -- Quality scores
  quality_score DECIMAL(5, 2),
  relevance_score DECIMAL(5, 2),

  created_at TIMESTAMP DEFAULT NOW()
);

-- Prompt quality assessments
CREATE TABLE prompt_quality_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  prompt_text TEXT NOT NULL,

  -- Scores (0-100)
  overall_score DECIMAL(5, 2),
  clarity_score DECIMAL(5, 2),
  specificity_score DECIMAL(5, 2),
  citation_potential_score DECIMAL(5, 2),

  -- Analysis
  suggestions JSONB DEFAULT '[]'::jsonb,
  estimated_cost DECIMAL(10, 6),

  assessed_at TIMESTAMP DEFAULT NOW()
);

-- Generated test queries
CREATE TABLE generated_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  generation_batch_id UUID,
  query_text TEXT NOT NULL,
  persona TEXT,
  journey_stage TEXT,
  topic TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## Key Services

### PromptTemplateService
```typescript
class PromptTemplateService {
  async createTemplate(template: PromptTemplate): Promise<PromptTemplate>
  async versionTemplate(templateId: string, changes: Partial<PromptTemplate>): Promise<PromptTemplate>
  async instantiateTemplate(templateId: string, variables: Record<string, string>): Promise<string>
}
```

### PromptTestService
```typescript
class PromptTestService {
  async createTest(test: PromptTest): Promise<PromptTest>
  async addVariant(testId: string, variant: PromptVariant): Promise<PromptVariant>
  async runTest(testId: string): Promise<void>
  async getResults(testId: string): Promise<TestResults>
  async analyzeWinner(testId: string): Promise<WinnerAnalysis>
}
```

### PromptQualityService
```typescript
class PromptQualityService {
  async assessPrompt(promptText: string): Promise<QualityAssessment>
  async suggestImprovements(promptText: string): Promise<string[]>
}
```

### QueryGenerationService
```typescript
class QueryGenerationService {
  async generateQueries(config: GenerationConfig): Promise<string[]>
  async generateFromSeeds(seeds: string[], count: number): Promise<string[]>
  async generateForPersona(persona: string, count: number): Promise<string[]>
}
```

---

## UI Pages

```
app/dashboard/prompts/
  ├── page.tsx                    # Prompt library
  ├── [templateId]/
  │   └── page.tsx                # Template detail
  ├── tests/
  │   ├── page.tsx                # Test runs list
  │   ├── new/
  │   │   └── page.tsx            # Create test
  │   └── [testId]/
  │       └── page.tsx            # Test results
  └── generate/
      └── page.tsx                # Query generation
```

---

## Success Criteria

- ✅ Users can save and version prompt templates
- ✅ A/B testing framework works end-to-end
- ✅ Quality scoring provides actionable feedback
- ✅ Synthetic query generation creates realistic queries
- ✅ Statistical significance calculated for test winners

---

**Created**: 2025-10-09
**Estimated Completion**: 2025-11-25 (2 weeks after Phase 20)
