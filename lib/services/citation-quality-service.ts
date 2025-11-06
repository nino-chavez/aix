/**
 * Citation Quality Service
 * Calculates quality scores for citations based on various indicators
 * P1-017: Citation Quality Indicators
 */

'use server';

import { createClient } from '@/lib/supabase/server';

export interface CitationQualityScore {
  citationId: string;
  url: string;
  domain: string;

  // Quality indicators
  domainAuthority: number | null; // 0-100 (from external API or internal metrics)
  verificationStatus: 'valid' | 'invalid' | 'inaccessible' | 'unverified' | 'error';
  isVerified: boolean;

  // Content quality signals
  hasTitle: boolean;
  hasSnippet: boolean;
  hasHTTPS: boolean;

  // Citation patterns
  citationCount: number; // How many times this domain/URL has been cited
  recency: 'recent' | 'moderate' | 'old' | 'unknown'; // Last time cited

  // Calculated quality score
  qualityScore: number; // 0-100
  qualityGrade: 'excellent' | 'good' | 'fair' | 'poor';

  // Recommendations
  trustworthy: boolean;
  warnings: string[];
}

/**
 * Calculate citation quality score
 */
export async function calculateCitationQuality(
  citationId: string
): Promise<CitationQualityScore> {
  const supabase = await createClient();

  // Fetch citation with verification status
  const { data: citation, error } = await supabase
    .from('citations')
    .select('*')
    .eq('id', citationId)
    .single();

  if (error || !citation) {
    throw new Error('Citation not found');
  }

  // Count how many times this domain has been cited
  const { count: domainCitationCount } = await supabase
    .from('citations')
    .select('id', { count: 'exact', head: true })
    .eq('domain', citation.domain);

  // Count how many times this exact URL has been cited
  const { count: urlCitationCount } = await supabase
    .from('citations')
    .select('id', { count: 'exact', head: true })
    .eq('url', citation.url);

  // Use domain count for quality scoring (more relevant)
  const totalCitationCount = domainCitationCount || 0;

  // Check domain quality signals
  const hasHTTPS = citation.url?.startsWith('https://') || false;
  const hasTitle = !!citation.title;
  const hasSnippet = !!citation.snippet;

  // Get verification status
  const verificationStatus =
    (citation.verification_status as CitationQualityScore['verificationStatus']) || 'unverified';
  const isVerified = citation.verified || false;

  // Calculate quality score (0-100)
  let qualityScore = 0;

  // Verification status (40 points)
  if (verificationStatus === 'valid') {
    qualityScore += 40;
  } else if (verificationStatus === 'unverified') {
    qualityScore += 20;
  } else if (verificationStatus === 'inaccessible') {
    qualityScore += 10;
  }
  // invalid and error get 0 points

  // HTTPS (10 points)
  if (hasHTTPS) {
    qualityScore += 10;
  }

  // Has metadata (20 points)
  if (hasTitle) qualityScore += 10;
  if (hasSnippet) qualityScore += 10;

  // Citation frequency (30 points)
  // More citations = higher quality (up to 30 points)
  // Logarithmic scale: 1 citation = 5 points, 10 citations = 20 points, 50+ = 30 points
  const citationFrequencyScore = Math.min(30, Math.log10(Math.max(1, totalCitationCount)) * 10);
  qualityScore += citationFrequencyScore;

  // Determine grade
  let qualityGrade: 'excellent' | 'good' | 'fair' | 'poor';
  if (qualityScore >= 80) qualityGrade = 'excellent';
  else if (qualityScore >= 60) qualityGrade = 'good';
  else if (qualityScore >= 40) qualityGrade = 'fair';
  else qualityGrade = 'poor';

  // Generate warnings
  const warnings: string[] = [];
  if (!hasHTTPS) warnings.push('Not using HTTPS');
  if (!isVerified && verificationStatus !== 'valid') warnings.push('Not verified');
  if (verificationStatus === 'invalid') warnings.push('URL is invalid');
  if (verificationStatus === 'inaccessible') warnings.push('URL is not accessible');
  if (!hasTitle && !hasSnippet) warnings.push('Missing metadata');
  if (totalCitationCount === 0) warnings.push('New citation - not yet validated by usage');
  if (qualityScore < 40) warnings.push('Low quality score - review recommended');

  const trustworthy =
    qualityScore >= 60 && verificationStatus === 'valid' && hasHTTPS && (hasTitle || hasSnippet);

  // Determine recency (if we have created_at)
  let recency: 'recent' | 'moderate' | 'old' | 'unknown' = 'unknown';
  if (citation.created_at) {
    const createdAt = new Date(citation.created_at);
    const daysSinceCreation = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceCreation < 30) recency = 'recent';
    else if (daysSinceCreation < 180) recency = 'moderate';
    else recency = 'old';
  }

  return {
    citationId: citation.id,
    url: citation.url,
    domain: citation.domain,
    domainAuthority: null, // TODO: Integrate with domain authority API
    verificationStatus,
    isVerified,
    hasTitle,
    hasSnippet,
    hasHTTPS,
    citationCount: totalCitationCount,
    recency,
    qualityScore: Math.round(qualityScore),
    qualityGrade,
    trustworthy,
    warnings,
  };
}

/**
 * Calculate quality scores for multiple citations
 */
export async function calculateBulkCitationQuality(
  citationIds: string[]
): Promise<Map<string, CitationQualityScore>> {
  const results = new Map<string, CitationQualityScore>();

  // Process in parallel but with some batching to avoid overwhelming the database
  const batchSize = 10;
  for (let i = 0; i < citationIds.length; i += batchSize) {
    const batch = citationIds.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (id) => {
        try {
          const quality = await calculateCitationQuality(id);
          results.set(id, quality);
        } catch (error) {
          console.error(`Failed to calculate quality for citation ${id}:`, error);
        }
      })
    );
  }

  return results;
}

