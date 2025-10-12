/**
 * Model Configuration Utilities
 *
 * Pure utility functions for model configuration that can be used in both
 * client and server components.
 */

export type FeatureType =
  | 'query_generation'
  | 'narrative_extraction'
  | 'brand_analysis'
  | 'query_recommendations'
  | 'nl_query_parsing'
  | 'prompt_quality';

/**
 * Get feature name display label
 */
export function getFeatureLabel(feature: FeatureType): string {
  const labels: Record<FeatureType, string> = {
    query_generation: 'Query Generation',
    narrative_extraction: 'Narrative Extraction',
    brand_analysis: 'Brand Analysis',
    query_recommendations: 'Query Recommendations',
    nl_query_parsing: 'Natural Language Parsing',
    prompt_quality: 'Prompt Quality Assessment',
  };

  return labels[feature];
}

/**
 * Get feature description
 */
export function getFeatureDescription(feature: FeatureType): string {
  const descriptions: Record<FeatureType, string> = {
    query_generation:
      'Generate search queries from URLs and content analysis',
    narrative_extraction:
      'Extract narratives and themes from search results',
    brand_analysis: 'Analyze brand mentions and sentiment in content',
    query_recommendations:
      'Generate AI-powered query suggestions based on context',
    nl_query_parsing:
      'Parse natural language queries into structured filters',
    prompt_quality:
      'Assess and improve prompt quality for better results',
  };

  return descriptions[feature];
}
