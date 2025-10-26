/**
 * Funnel Coverage Analysis Service
 * Phase 7: Content Intelligence - Week 4
 *
 * Analyze content library to identify gaps by funnel stage
 */

import Anthropic from '@anthropic-ai/sdk';
import { listContentItems, getContentCountByStage } from './content-library-service';
import type {
  FunnelCoverage,
  ContentItem,
  ContentType,
  FunnelStage,
} from '@/types/content-library';

// =====================================================
// LLM Client
// =====================================================

function getAnthropicClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY environment variable is required');
  }

  return new Anthropic({ apiKey });
}

// =====================================================
// Coverage Analysis Function
// =====================================================

/**
 * Analyze funnel coverage for an organization
 */
export async function analyzeFunnelCoverage(organizationId: string): Promise<FunnelCoverage> {
  console.log('[Funnel Coverage] Analyzing for organization:', organizationId);

  // 1. Get content counts by stage
  const counts = await getContentCountByStage(organizationId);

  if (counts.total === 0) {
    // No content - return empty analysis
    return createEmptyCoverage();
  }

  // 2. Get all content items
  const allContent = await listContentItems(organizationId);

  // 3. Separate by funnel stage
  const awarenessContent = allContent.filter((c) => c.funnelStage === 'awareness');
  const considerationContent = allContent.filter((c) => c.funnelStage === 'consideration');
  const decisionContent = allContent.filter((c) => c.funnelStage === 'decision');

  // 4. Calculate percentages
  const percentages = {
    awareness: Math.round((counts.awareness / counts.total) * 100),
    consideration: Math.round((counts.consideration / counts.total) * 100),
    decision: Math.round((counts.decision / counts.total) * 100),
  };

  // 5. Analyze content types
  const topContentTypes = {
    awareness: analyzeContentTypes(awarenessContent),
    consideration: analyzeContentTypes(considerationContent),
    decision: analyzeContentTypes(decisionContent),
  };

  // 6. Identify gaps using LLM
  const [awarenessGaps, considerationGaps, decisionGaps] = await Promise.all([
    identifyGaps(awarenessContent, 'awareness'),
    identifyGaps(considerationContent, 'consideration'),
    identifyGaps(decisionContent, 'decision'),
  ]);

  // 7. Build coverage object
  const coverage: FunnelCoverage = {
    awareness: {
      contentCount: counts.awareness,
      percentage: percentages.awareness,
      topContentTypes: topContentTypes.awareness,
      gaps: awarenessGaps,
    },
    consideration: {
      contentCount: counts.consideration,
      percentage: percentages.consideration,
      topContentTypes: topContentTypes.consideration,
      gaps: considerationGaps,
    },
    decision: {
      contentCount: counts.decision,
      percentage: percentages.decision,
      topContentTypes: topContentTypes.decision,
      gaps: decisionGaps,
    },
    recommendations: [],
  };

  // 8. Generate recommendations
  coverage.recommendations = generateRecommendations(coverage);

  console.log('[Funnel Coverage] Analysis complete:', {
    total: counts.total,
    distribution: percentages,
    recommendations: coverage.recommendations.length,
  });

  return coverage;
}

/**
 * Create empty coverage (no content)
 */
function createEmptyCoverage(): FunnelCoverage {
  return {
    awareness: {
      contentCount: 0,
      percentage: 0,
      topContentTypes: [],
      gaps: ['No content available'],
    },
    consideration: {
      contentCount: 0,
      percentage: 0,
      topContentTypes: [],
      gaps: ['No content available'],
    },
    decision: {
      contentCount: 0,
      percentage: 0,
      topContentTypes: [],
      gaps: ['No content available'],
    },
    recommendations: ['Create initial content across all funnel stages'],
  };
}

/**
 * Analyze content type distribution
 */
function analyzeContentTypes(content: ContentItem[]): Array<{ type: ContentType; count: number }> {
  const typeCounts: Record<string, number> = {};

  for (const item of content) {
    typeCounts[item.contentType] = (typeCounts[item.contentType] || 0) + 1;
  }

  return Object.entries(typeCounts)
    .map(([type, count]) => ({ type: type as ContentType, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Identify content gaps using LLM
 */
async function identifyGaps(
  content: ContentItem[],
  stage: FunnelStage
): Promise<string[]> {
  const anthropic = getAnthropicClient();

  // If no content, return generic gaps
  if (content.length === 0) {
    return getDefaultGaps(stage);
  }

  console.log('[Funnel Coverage] Identifying gaps for', stage, 'stage');

  const contentTitles = content.map((c) => c.title).join('\n- ');

  const stageDescription = {
    awareness: 'educational content that helps users understand problems and concepts',
    consideration: 'comparison content that helps users evaluate different solutions',
    decision: 'transactional content that helps users make purchase decisions',
  }[stage];

  const prompt = `Analyze this list of ${stage} stage content and identify 3-5 specific content gaps.

**Stage:** ${stage}
**Stage Purpose:** ${stageDescription}

**Existing Content Titles:**
- ${contentTitles}

---

**Instructions:**
1. Identify specific topics, angles, or content types that are MISSING
2. Focus on gaps that would improve funnel coverage
3. Be specific (e.g., "Beginner's guide to [topic]" not "More guides")
4. Consider different content formats (blog posts, guides, FAQs, etc.)
5. Return 3-5 actionable gaps

**Respond ONLY with a JSON array of strings:**
["Specific gap 1", "Specific gap 2", "Specific gap 3", ...]`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 400,
      temperature: 0.3,
      messages: [{ role: 'user', content: prompt }],
    });

    const responseContent = response.content[0];

    if (responseContent.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const gaps = JSON.parse(responseContent.text);

    if (!Array.isArray(gaps)) {
      throw new Error('Response is not an array');
    }

    const validGaps = gaps.filter((g) => typeof g === 'string' && g.trim().length > 0).slice(0, 5);

    console.log('[Funnel Coverage] Identified', validGaps.length, 'gaps for', stage);

    return validGaps;
  } catch (error) {
    console.error('[Funnel Coverage] Gap identification error:', error);

    // Fallback to default gaps
    return getDefaultGaps(stage);
  }
}

/**
 * Get default gaps for a stage (fallback)
 */
function getDefaultGaps(stage: FunnelStage): string[] {
  switch (stage) {
    case 'awareness':
      return [
        "Beginner's guide to core concepts",
        'Common problems and challenges',
        'Educational blog posts',
      ];
    case 'consideration':
      return [
        'Comparison guides (solution A vs solution B)',
        'Feature breakdown and analysis',
        'Use case examples',
      ];
    case 'decision':
      return [
        'Pricing and packages overview',
        'ROI calculator or cost analysis',
        'Customer success stories',
      ];
  }
}

/**
 * Generate recommendations based on coverage analysis
 */
function generateRecommendations(coverage: FunnelCoverage): string[] {
  const recommendations: string[] = [];

  // Target distributions (best practices)
  const targets = {
    awareness: { min: 30, max: 40, label: '30-40%' },
    consideration: { min: 40, max: 50, label: '40-50%' },
    decision: { min: 20, max: 30, label: '20-30%' },
  };

  // Check awareness coverage
  if (coverage.awareness.percentage < targets.awareness.min) {
    recommendations.push(
      `Increase awareness content (currently ${coverage.awareness.percentage}%, target: ${targets.awareness.label})`
    );
  } else if (coverage.awareness.percentage > targets.awareness.max) {
    recommendations.push(
      `Reduce awareness content focus (currently ${coverage.awareness.percentage}%, target: ${targets.awareness.label})`
    );
  }

  // Check consideration coverage
  if (coverage.consideration.percentage < targets.consideration.min) {
    recommendations.push(
      `Increase consideration content (currently ${coverage.consideration.percentage}%, target: ${targets.consideration.label})`
    );
  } else if (coverage.consideration.percentage > targets.consideration.max) {
    recommendations.push(
      `Reduce consideration content focus (currently ${coverage.consideration.percentage}%, target: ${targets.consideration.label})`
    );
  }

  // Check decision coverage
  if (coverage.decision.percentage < targets.decision.min) {
    recommendations.push(
      `Increase decision content (currently ${coverage.decision.percentage}%, target: ${targets.decision.label})`
    );
  } else if (coverage.decision.percentage > targets.decision.max) {
    recommendations.push(
      `Reduce decision content focus (currently ${coverage.decision.percentage}%, target: ${targets.decision.label})`
    );
  }

  // Add specific gap recommendations (top 2 per stage)
  if (coverage.awareness.gaps.length > 0 && coverage.awareness.gaps[0] !== 'No content available') {
    recommendations.push(`Awareness gap: ${coverage.awareness.gaps[0]}`);
    if (coverage.awareness.gaps.length > 1) {
      recommendations.push(`Awareness gap: ${coverage.awareness.gaps[1]}`);
    }
  }

  if (
    coverage.consideration.gaps.length > 0 &&
    coverage.consideration.gaps[0] !== 'No content available'
  ) {
    recommendations.push(`Consideration gap: ${coverage.consideration.gaps[0]}`);
  }

  if (coverage.decision.gaps.length > 0 && coverage.decision.gaps[0] !== 'No content available') {
    recommendations.push(`Decision gap: ${coverage.decision.gaps[0]}`);
  }

  // If no recommendations yet, everything is good
  if (recommendations.length === 0) {
    recommendations.push('Funnel coverage is well-balanced');
  }

  return recommendations.slice(0, 8); // Max 8 recommendations
}

/**
 * Get coverage summary (simplified view)
 */
export async function getCoverageSummary(
  organizationId: string
): Promise<{
  total: number;
  distribution: { awareness: number; consideration: number; decision: number };
  isBalanced: boolean;
  primaryGap: FunnelStage | null;
}> {
  const counts = await getContentCountByStage(organizationId);

  const percentages = {
    awareness: counts.total > 0 ? Math.round((counts.awareness / counts.total) * 100) : 0,
    consideration: counts.total > 0 ? Math.round((counts.consideration / counts.total) * 100) : 0,
    decision: counts.total > 0 ? Math.round((counts.decision / counts.total) * 100) : 0,
  };

  // Check if balanced (within target ranges)
  const isBalanced =
    percentages.awareness >= 30 &&
    percentages.awareness <= 40 &&
    percentages.consideration >= 40 &&
    percentages.consideration <= 50 &&
    percentages.decision >= 20 &&
    percentages.decision <= 30;

  // Find primary gap (stage with lowest percentage)
  let primaryGap: FunnelStage | null = null;
  if (!isBalanced && counts.total > 0) {
    const sorted = Object.entries(percentages).sort((a, b) => a[1] - b[1]);
    primaryGap = sorted[0][0] as FunnelStage;
  }

  return {
    total: counts.total,
    distribution: percentages,
    isBalanced,
    primaryGap,
  };
}
