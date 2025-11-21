/**
 * Citation Quality Scoring Service
 * Phase 8: Source Intelligence - Week 3
 *
 * Score citation quality using LLM-based relevance and context analysis
 */

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';
import { getCitationSourceByDomain } from './citation-source-service';
import { calculateInternalAuthorityScore } from './internal-authority-service';
import type {
  CitationQualityScore,
  CitationContext,
  RelevanceAnalysisResult,
  ContextQualityAnalysisResult,
  AggregateQualityAnalysis,
  QualityScoringInput,
  BatchQualityScoringResult,
} from '@/types/citation-analysis';
import {
  calculatePositionScore,
  calculateOverallQualityScore,
  extractDomain,
  createCitationAnalysisError,
} from '@/types/citation-analysis';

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
// LLM-Based Analysis
// =====================================================

/**
 * Analyze relevance of citation to query using LLM
 */
async function analyzeRelevance(context: CitationContext): Promise<RelevanceAnalysisResult> {
  const anthropic = getAnthropicClient();

  console.log('[Citation Quality] Analyzing relevance for query:', context.query);

  const prompt = `Analyze how relevant this citation is to the user's query.

**Query:** "${context.query}"

**Cited URL:** ${context.citedUrl}

**Full Answer:** ${context.answerText.slice(0, 1500)}

---

**Instructions:**
1. Evaluate if the cited source directly answers or relates to the query
2. Consider if it's a primary source or supporting evidence
3. Rate relevance on 0-100 scale:
   - 90-100: Directly answers query, primary source
   - 70-89: Highly relevant, strong supporting evidence
   - 50-69: Moderately relevant, provides context
   - 30-49: Tangentially related
   - 0-29: Barely relevant or off-topic

**Respond ONLY with valid JSON:**
{
  "relevanceScore": 0-100,
  "reasoning": "Brief explanation (1-2 sentences)",
  "isHighlyRelevant": true/false
}`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 300,
      temperature: 0,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];

    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const result = JSON.parse(content.text);

    console.log('[Citation Quality] Relevance analysis complete:', result.relevanceScore);

    return result;
  } catch (error) {
    console.error('[Citation Quality] Relevance analysis error:', error);
    throw createCitationAnalysisError(
      'LLM_ANALYSIS_FAILED',
      `Failed to analyze relevance: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Analyze context quality of citation using LLM
 */
async function analyzeContextQuality(context: CitationContext): Promise<ContextQualityAnalysisResult> {
  const anthropic = getAnthropicClient();

  console.log('[Citation Quality] Analyzing context quality for:', context.citedUrl);

  const prompt = `Analyze the quality and depth of how this source is cited in the answer.

**Citation Text (surrounding context):**
${context.citationText}

**Cited URL:** ${context.citedUrl}

---

**Instructions:**
1. Evaluate how the source is used in the answer
2. Classify context type:
   - **primary-source**: Main source of information, extensively referenced
   - **supporting-evidence**: Supports main points, cited meaningfully
   - **passing-mention**: Brief mention, minimal context

3. Rate context quality on 0-100 scale:
   - 90-100: Extensively referenced, critical to answer
   - 70-89: Well-integrated, meaningful context
   - 50-69: Adequately referenced, provides value
   - 30-49: Brief mention, limited context
   - 0-29: Barely mentioned, superficial

**Respond ONLY with valid JSON:**
{
  "contextQualityScore": 0-100,
  "reasoning": "Brief explanation (1-2 sentences)",
  "contextType": "primary-source" | "supporting-evidence" | "passing-mention"
}`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 300,
      temperature: 0,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];

    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const result = JSON.parse(content.text);

    console.log('[Citation Quality] Context quality analysis complete:', result.contextQualityScore);

    return result;
  } catch (error) {
    console.error('[Citation Quality] Context quality analysis error:', error);
    throw createCitationAnalysisError(
      'LLM_ANALYSIS_FAILED',
      `Failed to analyze context quality: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

// =====================================================
// Citation Quality Scoring
// =====================================================

/**
 * Score a single citation
 */
export async function scoreCitation(
  citationId: string,
  organizationId: string
): Promise<CitationQualityScore> {
  const supabase = await createClient();

  console.log('[Citation Quality] Scoring citation:', citationId);

  // Get citation from query_results
  const { data: result, error } = await supabase
    .from('query_results')
    .select('id, query_text, answer_text, citations, provider')
    .eq('id', citationId)
    .eq('organization_id', organizationId)
    .single();

  if (error || !result) {
    throw createCitationAnalysisError('INVALID_CITATION_ID', `Citation with ID "${citationId}" not found`);
  }

  if (!result.citations || !Array.isArray(result.citations) || result.citations.length === 0) {
    throw createCitationAnalysisError('NO_CITATIONS_FOUND', 'No citations found in query result');
  }

  // For simplicity, score the first citation
  // In production, would need to specify which citation within the result
  const citation = result.citations[0];
  const position = 0;
  const totalCitations = result.citations.length;

  const citingDomain = extractDomain(citation.url);

  // Get domain authority score
  let domainAuthorityScore = 50; // Default if not found
  try {
    // Try paid API first (Moz/Ahrefs)
    const citationSource = await getCitationSourceByDomain(citingDomain, organizationId);
    if (citationSource && citationSource.domainAuthority) {
      domainAuthorityScore = citationSource.domainAuthority;
    } else {
      // Fallback to internal authority scoring
      const internalScore = await calculateInternalAuthorityScore(citingDomain, organizationId);
      domainAuthorityScore = internalScore.totalScore;
    }
  } catch (error) {
    console.warn('[Citation Quality] Could not fetch domain authority:', error);
    // Use internal scoring as last resort
    try {
      const internalScore = await calculateInternalAuthorityScore(citingDomain, organizationId);
      domainAuthorityScore = internalScore.totalScore;
    } catch (e) {
      console.warn('[Citation Quality] Internal scoring also failed:', e);
    }
  }

  // Calculate position score
  const positionScore = calculatePositionScore(position, totalCitations);

  // Prepare context for LLM analysis
  const context: CitationContext = {
    query: result.query_text,
    answerText: result.answer_text || '',
    citationText: citation.context || citation.url, // Use context if available, else URL
    citedUrl: citation.url,
    position,
    totalCitations,
  };

  // LLM-based relevance analysis
  const relevanceAnalysis = await analyzeRelevance(context);

  // LLM-based context quality analysis
  const contextQualityAnalysis = await analyzeContextQuality(context);

  // Calculate overall quality score
  const overallQualityScore = calculateOverallQualityScore({
    domainAuthorityScore,
    relevanceScore: relevanceAnalysis.relevanceScore,
    contextQualityScore: contextQualityAnalysis.contextQualityScore,
    positionScore,
  });

  const qualityScore: CitationQualityScore = {
    citationId,
    query: result.query_text,
    citedDomain: citingDomain,
    citingDomain,
    domainAuthorityScore,
    relevanceScore: relevanceAnalysis.relevanceScore,
    contextQualityScore: contextQualityAnalysis.contextQualityScore,
    positionScore,
    overallQualityScore,
    relevanceReasoning: relevanceAnalysis.reasoning,
    contextReasoning: contextQualityAnalysis.reasoning,
    scoredAt: new Date().toISOString(),
    scoringVersion: '1.0',
  };

  console.log('[Citation Quality] Citation scored:', {
    citationId,
    overallQualityScore,
  });

  return qualityScore;
}

/**
 * Batch score citations
 */
export async function batchScoreCitations(input: QualityScoringInput): Promise<BatchQualityScoringResult> {
  const { organizationId, citationIds, forceRescore = false } = input;

  console.log('[Citation Quality] Batch scoring citations');

  const supabase = await createClient();

  // Get citation IDs to score
  let idsToScore: string[] = [];

  if (citationIds && citationIds.length > 0) {
    idsToScore = citationIds;
  } else {
    // Get all query results for organization
    const { data: results, error } = await supabase
      .from('query_results')
      .select('id')
      .eq('organization_id', organizationId)
      .not('citations', 'is', null);

    if (error) {
      throw createCitationAnalysisError('DATABASE_ERROR', `Failed to fetch query results: ${error.message}`);
    }

    idsToScore = results?.map((r) => r.id) || [];
  }

  console.log('[Citation Quality] Scoring', idsToScore.length, 'citations');

  let scored = 0;
  let skipped = 0;
  let failed = 0;
  const errors: Array<{ citationId: string; error: string }> = [];

  // Score each citation
  for (const citationId of idsToScore) {
    try {
      // Check if already scored (if not forcing rescore)
      if (!forceRescore) {
        // In production, would check if quality score already exists
        // For now, always score
      }

      await scoreCitation(citationId, organizationId);
      scored++;

      // Rate limit: wait 1 second between LLM calls
      if (scored < idsToScore.length) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error('[Citation Quality] Error scoring citation:', citationId, error);
      failed++;
      errors.push({
        citationId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  console.log('[Citation Quality] Batch scoring complete:', {
    scored,
    skipped,
    failed,
  });

  return {
    scored,
    skipped,
    failed,
    errors,
  };
}

// =====================================================
// Aggregate Analysis
// =====================================================

/**
 * Analyze aggregate citation quality
 */
export async function analyzeAggregateQuality(
  organizationId: string
): Promise<AggregateQualityAnalysis> {
  console.log('[Citation Quality] Analyzing aggregate quality for:', organizationId);

  // In production, would query from citation_quality_scores table
  // For now, return placeholder data
  // This would need the migration and actual data storage first

  const supabase = await createClient();

  // Get all query results
  const { data: results, error } = await supabase
    .from('query_results')
    .select('id, provider, citations')
    .eq('organization_id', organizationId)
    .not('citations', 'is', null);

  if (error) {
    throw createCitationAnalysisError('DATABASE_ERROR', `Failed to fetch query results: ${error.message}`);
  }

  const totalCitations = results?.reduce((sum, r) => sum + (r.citations?.length || 0), 0) || 0;

  // Placeholder analysis
  return {
    organizationId,
    totalCitations,
    citationsScored: 0,
    averageQualityScore: 0,
    highQualityCitations: 0,
    mediumQualityCitations: 0,
    lowQualityCitations: 0,
    averageDomainAuthorityScore: 0,
    averageRelevanceScore: 0,
    averageContextQualityScore: 0,
    averagePositionScore: 0,
    qualityByProvider: {},
    topQualityCitations: [],
    recommendations: [
      'No citation quality scores available yet',
      'Run batch scoring to analyze citation quality',
    ],
  };
}
