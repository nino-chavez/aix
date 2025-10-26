/**
 * Recommendation Template Service
 * Feature 9: Consultant Dashboard & Tools
 *
 * Auto-generates recommendations based on AEO scores and maps to service offerings
 */

import { createClient } from '@supabase/supabase-js';
import type {
  RecommendationTemplate,
  GeneratedRecommendation,
  AutoRecommendationInput,
  AutoRecommendationResult,
  ServiceOffering,
  ServiceTier,
} from '@/types/consultant-dashboard';
import { SERVICE_TIER_PRICING } from '@/types/consultant-dashboard';

// Initialize Supabase client for server-side operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Built-in recommendation templates
 * These are seeded into the database on first run
 */
const BUILT_IN_TEMPLATES: Omit<RecommendationTemplate, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    type: 'low_visibility',
    title: 'Improve AI Visibility and Citation Rate',
    description: 'Low citation rate across LLM providers indicates poor visibility in AI-generated answers',
    priority: 'critical',
    category: 'strategy',
    triggers: {
      scoreThreshold: [
        { dimension: 'visibility', operator: '<', value: 50 },
        { dimension: 'overall', operator: '<', value: 60 },
      ],
    },
    problemStatement:
      '{{organizationName}} currently appears in only {{citationRate}}% of relevant AI-generated answers, significantly below industry benchmarks. This limits brand discovery for users researching solutions.',
    solutionOverview:
      'Implement a comprehensive AEO strategy to increase visibility across major LLM platforms (ChatGPT, Claude, Gemini, Perplexity). Focus on query coverage, content optimization, and technical infrastructure.',
    implementationSteps: [
      'Expand query coverage to 100+ high-value queries across all funnel stages',
      'Optimize existing content with structured data (Schema.org)',
      'Ensure AI crawlers can access all key pages (robots.txt audit)',
      'Create FAQ content targeting common user questions',
      'Build authoritative backlink profile from high-DA sources',
    ],
    successMetrics: [
      'Visibility score increases from {{currentVisibility}} to 70+',
      'Citation rate increases by 50-100%',
      'Appear in top 3 cited sources for 30%+ of queries',
      'Coverage across all 4 major LLM platforms',
    ],
    serviceOfferings: [
      {
        tier: 'growth',
        name: 'AEO Visibility Optimization',
        description: 'Comprehensive visibility improvement program',
        priceRange: SERVICE_TIER_PRICING.growth.priceRange,
        deliverables: [
          'AEO Readiness Score assessment',
          'Competitive benchmarking (10 competitors)',
          'Query expansion (100+ queries)',
          'Content optimization strategy',
          'Technical implementation roadmap',
          'Quarterly monitoring (3 months)',
        ],
        timeline: '8-12 weeks',
        expectedImpact: '50-100% increase in citation rate, 25-35 point score improvement',
      },
    ],
    isCustomizable: true,
    customFields: [
      { name: 'citationRate', type: 'number', required: true },
      { name: 'currentVisibility', type: 'number', required: true },
    ],
  },
  {
    type: 'poor_content_readiness',
    title: 'Enhance Content Readiness for AI Systems',
    description: 'Content lacks structured data and factual density needed for AI comprehension',
    priority: 'high',
    category: 'technical',
    triggers: {
      scoreThreshold: [{ dimension: 'contentReadiness', operator: '<', value: 50 }],
    },
    problemStatement:
      '{{organizationName}} content is not optimized for AI systems. Missing Schema.org markup on {{schemaGapPercent}}% of pages and low factual density ({{factualDensity}} entities per 100 words vs. target of 10+).',
    solutionOverview:
      'Implement structured data markup across all key pages, increase factual density with specific data points, and ensure AI crawlers can access and index content efficiently.',
    implementationSteps: [
      'Audit existing content for Schema.org coverage',
      'Implement Organization, Product, Article, and FAQ schemas',
      'Increase factual density by adding statistics, data points, and named entities',
      'Optimize robots.txt to allow all AI bot access',
      'Improve page load speed for crawler efficiency',
    ],
    successMetrics: [
      'Content Readiness score increases from {{currentContentReadiness}} to 70+',
      'Schema.org markup on 90%+ of pages',
      'Factual density increases to 10+ entities per 100 words',
      'All 8 major AI bots can access site',
    ],
    serviceOfferings: [
      {
        tier: 'growth',
        name: 'Technical AEO Implementation',
        description: 'Complete technical optimization for AI systems',
        priceRange: { min: 75000, max: 150000 },
        deliverables: [
          'Structured Data Audit',
          'Schema.org implementation (10-50 pages)',
          'Content optimization guide',
          'robots.txt and crawlability fixes',
          'Performance optimization',
          '30-day post-implementation review',
        ],
        timeline: '4-6 weeks',
        expectedImpact: '30-40 point improvement in Content Readiness score',
      },
    ],
    isCustomizable: true,
    customFields: [
      { name: 'schemaGapPercent', type: 'number', required: true },
      { name: 'factualDensity', type: 'number', required: true },
      { name: 'currentContentReadiness', type: 'number', required: true },
    ],
  },
  {
    type: 'data_quality_issues',
    title: 'Improve Citation Source Quality and Diversity',
    description: 'Citations come from low-authority sources with poor diversity',
    priority: 'medium',
    category: 'strategy',
    triggers: {
      scoreThreshold: [{ dimension: 'dataQuality', operator: '<', value: 50 }],
    },
    problemStatement:
      '{{organizationName}} citations primarily come from low-authority sources (average DA {{averageDA}}). This undermines credibility and limits AI system trust.',
    solutionOverview:
      'Build authoritative backlink profile from high-DA publications, industry sites, and authoritative sources. Focus on quality over quantity.',
    implementationSteps: [
      'Identify high-authority target publications (DA 70+)',
      'Create linkable assets (research, data, tools)',
      'Outreach to industry publications for coverage',
      'Build relationships with authoritative sources',
      'Monitor citation source quality quarterly',
    ],
    successMetrics: [
      'Data Quality score increases from {{currentDataQuality}} to 70+',
      'Average citation source DA increases to 60+',
      'Citation diversity score (Shannon entropy) improves by 30%',
      '50%+ of citations from DA 70+ sources',
    ],
    serviceOfferings: [
      {
        tier: 'growth',
        name: 'Authority Building Program',
        description: 'Build high-authority backlink profile',
        priceRange: { min: 100000, max: 200000 },
        deliverables: [
          'Citation source audit',
          'High-authority target list (50+ publications)',
          'Linkable asset creation (3-5 pieces)',
          'Outreach campaign',
          'Quarterly monitoring and optimization',
        ],
        timeline: '3-6 months',
        expectedImpact: '25-35 point improvement in Data Quality score',
      },
    ],
    isCustomizable: true,
    customFields: [
      { name: 'averageDA', type: 'number', required: true },
      { name: 'currentDataQuality', type: 'number', required: true },
    ],
  },
  {
    type: 'content_gaps',
    title: 'Close High-Value Content Gaps',
    description: 'Missing content for high-value queries where competitors rank',
    priority: 'high',
    category: 'content',
    triggers: {
      scoreThreshold: [
        { dimension: 'visibility', operator: '<', value: 60 },
        { dimension: 'overall', operator: '<', value: 70 },
      ],
      criticalIssues: ['content_gaps'],
    },
    problemStatement:
      '{{organizationName}} is missing content for {{contentGapCount}}+ high-value queries where competitors consistently appear. This represents lost visibility opportunities.',
    solutionOverview:
      'Create targeted content pieces addressing identified gaps. Focus on awareness and consideration stage queries with high search volume.',
    implementationSteps: [
      'Prioritize content gaps by search volume and competition',
      'Create content briefs for top 20-30 gaps',
      'Produce high-quality, AI-optimized content',
      'Implement Schema.org markup on all new content',
      'Monitor performance and iterate',
    ],
    successMetrics: [
      'Close 80%+ of identified content gaps',
      'Visibility score increases from {{currentVisibility}} to 70+',
      'Citation rate for new content: 40%+',
      'Appear in top 5 sources for 50%+ of gap queries',
    ],
    serviceOfferings: [
      {
        tier: 'enterprise',
        name: 'Content Gap Closure Program',
        description: 'Comprehensive content production to close visibility gaps',
        priceRange: { min: 200000, max: 400000 },
        deliverables: [
          'Content gap analysis',
          'Content strategy and calendar',
          '30-50 AI-optimized content pieces',
          'Schema.org implementation',
          'Performance monitoring (6 months)',
        ],
        timeline: '3-6 months',
        expectedImpact: '40-60 point improvement in Visibility score, 2-3x citation rate',
      },
    ],
    isCustomizable: true,
    customFields: [
      { name: 'contentGapCount', type: 'number', required: true },
      { name: 'currentVisibility', type: 'number', required: true },
    ],
  },
];

/**
 * Seed built-in templates into database
 * Should be run once on initial setup
 */
export async function seedRecommendationTemplates() {
  const { data: existing } = await supabase.from('recommendation_templates').select('id').limit(1);

  // Skip if templates already exist
  if (existing && existing.length > 0) {
    return { seeded: false, message: 'Templates already exist' };
  }

  const templates = BUILT_IN_TEMPLATES.map((template) => ({
    type: template.type,
    title: template.title,
    description: template.description,
    priority: template.priority,
    category: template.category,
    triggers: template.triggers,
    problem_statement: template.problemStatement,
    solution_overview: template.solutionOverview,
    implementation_steps: template.implementationSteps,
    success_metrics: template.successMetrics,
    service_offerings: template.serviceOfferings,
    is_customizable: template.isCustomizable,
    custom_fields: template.customFields || [],
    is_active: true,
  }));

  const { error } = await supabase.from('recommendation_templates').insert(templates);

  if (error) {
    throw new Error(`Failed to seed templates: ${error.message}`);
  }

  return { seeded: true, count: templates.length };
}

/**
 * Check if a template matches the current scores and issues
 */
function templateMatches(
  template: any,
  scores: AutoRecommendationInput['currentScores'],
  criticalIssues: string[]
): boolean {
  const triggers = template.triggers || {};

  // Check score thresholds
  if (triggers.scoreThreshold && Array.isArray(triggers.scoreThreshold)) {
    for (const threshold of triggers.scoreThreshold) {
      const { dimension, operator, value } = threshold;
      const currentValue = scores[dimension as keyof typeof scores];

      let matches = false;
      if (operator === '<') matches = currentValue < value;
      else if (operator === '<=') matches = currentValue <= value;
      else if (operator === '>') matches = currentValue > value;
      else if (operator === '>=') matches = currentValue >= value;

      if (!matches) return false;
    }
  }

  // Check critical issues
  if (triggers.criticalIssues && Array.isArray(triggers.criticalIssues)) {
    const hasRequiredIssue = triggers.criticalIssues.some((issue: string) => criticalIssues.includes(issue));
    if (!hasRequiredIssue) return false;
  }

  return true;
}

/**
 * Populate template variables with actual values
 */
function populateTemplate(template: string, variables: Record<string, any>): string {
  let result = template;

  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`;
    result = result.replace(new RegExp(placeholder, 'g'), String(value));
  }

  return result;
}

/**
 * Generate recommendations for a client
 *
 * @param input Auto-recommendation input with scores and issues
 * @returns Generated recommendations mapped to service offerings
 */
export async function generateAutoRecommendations(
  input: AutoRecommendationInput
): Promise<AutoRecommendationResult> {
  const { organizationId, currentScores, criticalIssues, serviceTier } = input;

  // Fetch all active templates
  const { data: templates, error } = await supabase
    .from('recommendation_templates')
    .select('*')
    .eq('is_active', true)
    .order('priority', { ascending: true }); // Critical first

  if (error) {
    throw new Error(`Failed to fetch templates: ${error.message}`);
  }

  if (!templates || templates.length === 0) {
    // Seed templates if none exist
    await seedRecommendationTemplates();

    // Re-fetch
    const { data: reTemplates } = await supabase
      .from('recommendation_templates')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: true });

    if (!reTemplates) {
      throw new Error('No templates available');
    }

    templates.push(...reTemplates);
  }

  // Filter templates that match current state
  const matchingTemplates = templates.filter((template) => templateMatches(template, currentScores, criticalIssues));

  // Generate recommendations from templates
  const recommendations: GeneratedRecommendation[] = [];

  for (const template of matchingTemplates) {
    // Prepare variables for template population
    const variables: Record<string, any> = {
      organizationName: 'the organization', // Would be replaced with actual org name
      currentScore: currentScores.overall,
      currentVisibility: currentScores.visibility,
      currentContentReadiness: currentScores.contentReadiness,
      currentDataQuality: currentScores.dataQuality,
      currentAIOptimization: currentScores.aiOptimization,
      citationRate: Math.round(currentScores.visibility * 0.8), // Estimate
      schemaGapPercent: Math.round(100 - currentScores.contentReadiness),
      factualDensity: Math.round(currentScores.contentReadiness * 0.1),
      averageDA: Math.round(currentScores.dataQuality * 0.7),
      contentGapCount: Math.round((100 - currentScores.visibility) * 2),
    };

    // Populate template content
    const problemStatement = populateTemplate(template.problem_statement, variables);
    const solutionOverview = populateTemplate(template.solution_overview, variables);
    const implementationSteps = template.implementation_steps.map((step: string) => populateTemplate(step, variables));
    const successMetrics = template.success_metrics.map((metric: string) => populateTemplate(metric, variables));

    // Select recommended service offering (first one for now)
    const serviceOfferings: ServiceOffering[] = template.service_offerings || [];
    const recommendedService = serviceOfferings[0] || null;
    const recommendedTier: ServiceTier = recommendedService?.tier || serviceTier || 'growth';

    // Estimate value based on tier and priority
    let estimatedValue = recommendedService?.priceRange?.min || 100000;
    if (template.priority === 'critical') {
      estimatedValue = Math.max(estimatedValue, 150000);
    }

    const recommendation: GeneratedRecommendation = {
      id: crypto.randomUUID(),
      organizationId,
      templateId: template.id,
      type: template.type,
      title: template.title,
      problemStatement,
      solutionOverview,
      implementationSteps,
      successMetrics,
      recommendedTier,
      recommendedService: recommendedService || ({} as ServiceOffering),
      estimatedValue,
      priority: template.priority,
      status: 'pending',
      generatedAt: new Date(),
    };

    recommendations.push(recommendation);
  }

  // Calculate totals and breakdowns
  const totalEstimatedValue = recommendations.reduce((sum, r) => sum + r.estimatedValue, 0);

  const priorityBreakdown = {
    critical: recommendations.filter((r) => r.priority === 'critical').length,
    high: recommendations.filter((r) => r.priority === 'high').length,
    medium: recommendations.filter((r) => r.priority === 'medium').length,
    low: recommendations.filter((r) => r.priority === 'low').length,
  };

  // Get category from template
  const categoryBreakdown = {
    strategy: 0,
    technical: 0,
    content: 0,
    monitoring: 0,
  };

  for (const rec of recommendations) {
    const template = templates.find((t) => t.id === rec.templateId);
    if (template?.category) {
      categoryBreakdown[template.category as keyof typeof categoryBreakdown]++;
    }
  }

  // Store generated recommendations in database
  const recsToInsert = recommendations.map((rec) => ({
    organization_id: rec.organizationId,
    template_id: rec.templateId,
    type: rec.type,
    title: rec.title,
    problem_statement: rec.problemStatement,
    solution_overview: rec.solutionOverview,
    implementation_steps: rec.implementationSteps,
    success_metrics: rec.successMetrics,
    recommended_tier: rec.recommendedTier,
    recommended_service: rec.recommendedService,
    estimated_value: rec.estimatedValue,
    priority: rec.priority,
    status: rec.status,
    generated_at: rec.generatedAt.toISOString(),
  }));

  const { error: insertError } = await supabase.from('generated_recommendations').insert(recsToInsert);

  if (insertError) {
    console.error('Failed to store recommendations:', insertError);
    // Continue anyway - recommendations are still returned
  }

  const result: AutoRecommendationResult = {
    organizationId,
    recommendations,
    totalEstimatedValue,
    priorityBreakdown,
    categoryBreakdown,
    generatedAt: new Date(),
  };

  return result;
}
