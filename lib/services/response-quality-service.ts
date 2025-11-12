/**
 * Response Quality Scoring Service
 * P1-018: Response Quality Scoring
 * 
 * Scores LLM responses based on completeness, relevance, structure, and citation quality
 */

import { createClient } from '@/lib/supabase/server';
import type { LLMProvider } from '@/lib/api/llm-client-base';

export interface ResponseQualityScore {
  responseId: string;
  provider: LLMProvider;
  queryId: string;
  
  // Overall score (0-100)
  overallScore: number;
  grade: 'excellent' | 'good' | 'fair' | 'poor';
  
  // Component scores (0-100 each)
  completeness: number; // How complete is the answer?
  relevance: number; // How relevant is the answer to the query?
  structure: number; // How well-structured is the response?
  citationQuality: number; // Quality of citations provided
  
  // Detailed metrics
  metrics: {
    wordCount: number;
    sentenceCount: number;
    hasIntroduction: boolean;
    hasConclusion: boolean;
    paragraphCount: number;
    citationCount: number;
    avgCitationQuality: number;
    readabilityScore: number; // Flesch Reading Ease approximation
    keywordDensity: number; // Query keywords found in response
  };
  
  // Strengths and weaknesses
  strengths: string[];
  weaknesses: string[];
  
  // Recommendations
  recommendations: string[];
}

/**
 * Calculate quality score for a response
 */
export async function calculateResponseQuality(
  responseId: string
): Promise<ResponseQualityScore> {
  const supabase = await createClient();

  // Fetch response with query and citations
  const { data: response, error } = await supabase
    .from('llm_responses')
    .select(`
      id,
      query_id,
      provider,
      response_text,
      llm_queries!inner(query_text),
      citations(count)
    `)
    .eq('id', responseId)
    .single();

  if (error || !response) {
    throw new Error('Response not found');
  }

  const queryText = (response.llm_queries as any).query_text;
  const responseText = response.response_text || '';
  const citationCount = Array.isArray(response.citations) ? response.citations.length : 0;

  // Calculate metrics
  const wordCount = responseText.split(/\s+/).filter((w: string) => w.length > 0).length;
  const sentenceCount = responseText.split(/[.!?]+/).filter((s: string) => s.trim().length > 0).length;
  const paragraphs = responseText.split(/\n\s*\n/).filter((p: string) => p.trim().length > 0);
  const paragraphCount = paragraphs.length;

  // Check for introduction and conclusion (heuristic)
  const lowerText = responseText.toLowerCase();
  const hasIntroduction = paragraphCount > 0 && (
    lowerText.includes('introduction') ||
    lowerText.startsWith(paragraphs[0].toLowerCase().substring(0, 200)) ||
    lowerText.includes('first')
  );
  const hasConclusion = paragraphCount > 1 && (
    lowerText.includes('conclusion') ||
    lowerText.includes('summary') ||
    lowerText.includes('in summary') ||
    lowerText.includes('to conclude')
  );

  // Calculate keyword density (query keywords in response)
  const queryKeywords = queryText
    .toLowerCase()
    .split(/\s+/)
    .filter((w: string) => w.length > 3)
    .filter((w: string) => !['what', 'how', 'why', 'when', 'where', 'which', 'the', 'and', 'or', 'but'].includes(w));

  const responseLower = responseText.toLowerCase();
  const matchedKeywords = queryKeywords.filter((kw: string) => responseLower.includes(kw));
  const keywordDensity = queryKeywords.length > 0
    ? (matchedKeywords.length / queryKeywords.length) * 100
    : 0;

  // Readability score (simplified Flesch approximation)
  const avgSentenceLength = sentenceCount > 0 ? wordCount / sentenceCount : 0;
  const avgWordsPerSentence = avgSentenceLength;
  const readabilityScore = Math.max(0, Math.min(100, 206.835 - (1.015 * avgWordsPerSentence)));

  // Get citation quality (if citations exist)
  let avgCitationQuality = 0;
  if (citationCount > 0) {
    const citationIds = Array.isArray(response.citations)
      ? response.citations.map((c: any) => c.id)
      : [];
    
    if (citationIds.length > 0) {
      // Calculate average citation quality
      // For now, we'll use a simple heuristic based on citation metadata
      // In a full implementation, this would use the citation quality service
      const { data: citations } = await supabase
        .from('citations')
        .select('title, snippet, verification_status')
        .in('id', citationIds);

      if (citations && citations.length > 0) {
        const qualityScores = citations.map((c) => {
          let score = 50; // Base score
          if (c.title) score += 20;
          if (c.snippet) score += 15;
          if (c.verification_status === 'valid') score += 15;
          return score;
        });
        avgCitationQuality = qualityScores.reduce((sum, s) => sum + s, 0) / qualityScores.length;
      }
    }
  }

  // Calculate component scores
  // Completeness (0-100): Based on length, structure, and coverage
  let completeness = 0;
  if (wordCount > 0) {
    completeness += Math.min(40, (wordCount / 500) * 40); // Length component
    completeness += paragraphCount > 1 ? 20 : paragraphCount * 20; // Structure component
    completeness += keywordDensity * 0.4; // Coverage component
    completeness = Math.min(100, completeness);
  }

  // Relevance (0-100): Based on keyword matching and query alignment
  const relevance = Math.min(100, keywordDensity * 1.2);

  // Structure (0-100): Based on organization, paragraphs, intro/conclusion
  let structure = 0;
  structure += paragraphCount > 2 ? 30 : paragraphCount * 10;
  structure += hasIntroduction ? 25 : 0;
  structure += hasConclusion ? 25 : 0;
  structure += sentenceCount > 3 ? 20 : 0;
  structure = Math.min(100, structure);

  // Citation Quality (0-100): Based on citation count and quality
  let citationQualityScore = 0;
  if (citationCount > 0) {
    citationQualityScore = Math.min(100, (citationCount / 10) * 50 + avgCitationQuality * 0.5);
  } else {
    // Penalize responses without citations for factual queries
    if (queryText.toLowerCase().includes('what') || queryText.toLowerCase().includes('who') || queryText.toLowerCase().includes('when')) {
      citationQualityScore = 20; // Low score for factual queries without citations
    } else {
      citationQualityScore = 50; // Neutral for opinion/creative queries
    }
  }

  // Calculate overall score (weighted average)
  const overallScore = Math.round(
    completeness * 0.3 +
    relevance * 0.3 +
    structure * 0.2 +
    citationQualityScore * 0.2
  );

  // Determine grade
  let grade: 'excellent' | 'good' | 'fair' | 'poor';
  if (overallScore >= 80) grade = 'excellent';
  else if (overallScore >= 60) grade = 'good';
  else if (overallScore >= 40) grade = 'fair';
  else grade = 'poor';

  // Identify strengths
  const strengths: string[] = [];
  if (completeness >= 70) strengths.push('Comprehensive answer');
  if (relevance >= 70) strengths.push('Highly relevant to query');
  if (structure >= 70) strengths.push('Well-structured response');
  if (citationQualityScore >= 70) strengths.push('Good citation quality');
  if (wordCount > 200) strengths.push('Detailed response');
  if (citationCount > 5) strengths.push('Well-cited');

  // Identify weaknesses
  const weaknesses: string[] = [];
  if (completeness < 50) weaknesses.push('Incomplete answer');
  if (relevance < 50) weaknesses.push('Low relevance to query');
  if (structure < 50) weaknesses.push('Poor structure');
  if (citationQualityScore < 50 && citationCount === 0) weaknesses.push('Missing citations');
  if (wordCount < 100) weaknesses.push('Too brief');
  if (paragraphCount < 2) weaknesses.push('Poor organization');

  // Generate recommendations
  const recommendations: string[] = [];
  if (citationCount === 0 && (queryText.toLowerCase().includes('what') || queryText.toLowerCase().includes('who'))) {
    recommendations.push('Add citations to support factual claims');
  }
  if (structure < 60) {
    recommendations.push('Improve response structure with clear introduction and conclusion');
  }
  if (relevance < 60) {
    recommendations.push('Focus more directly on the query topic');
  }
  if (wordCount < 150) {
    recommendations.push('Provide more detailed explanation');
  }
  if (paragraphCount < 2) {
    recommendations.push('Organize response into multiple paragraphs');
  }

  return {
    responseId: response.id,
    provider: response.provider as LLMProvider,
    queryId: response.query_id,
    overallScore,
    grade,
    completeness: Math.round(completeness),
    relevance: Math.round(relevance),
    structure: Math.round(structure),
    citationQuality: Math.round(citationQualityScore),
    metrics: {
      wordCount,
      sentenceCount,
      hasIntroduction,
      hasConclusion,
      paragraphCount,
      citationCount,
      avgCitationQuality: Math.round(avgCitationQuality),
      readabilityScore: Math.round(readabilityScore),
      keywordDensity: Math.round(keywordDensity),
    },
    strengths,
    weaknesses,
    recommendations,
  };
}

/**
 * Calculate quality scores for multiple responses
 */
export async function calculateBulkResponseQuality(
  responseIds: string[]
): Promise<Map<string, ResponseQualityScore>> {
  const results = new Map<string, ResponseQualityScore>();

  await Promise.all(
    responseIds.map(async (id) => {
      try {
        const quality = await calculateResponseQuality(id);
        results.set(id, quality);
      } catch (error) {
        console.error(`Failed to calculate quality for response ${id}:`, error);
      }
    })
  );

  return results;
}

