/**
 * Search personas to influence LLM citation behavior
 * System prompts that guide models toward consumer-facing or commercial sources
 */

export type SearchPersona =
  | 'consumer'           // General consumer searching for products/services
  | 'enterprise-buyer'   // B2B buyer researching solutions
  | 'researcher'         // Academic/technical researcher
  | 'journalist'         // Media professional fact-checking
  | 'default';           // No persona (baseline behavior)

export interface PersonaConfig {
  systemPrompt: string;
  expectedSourceTypes: string[];
  description: string;
}

/**
 * Persona configurations that influence search and citation behavior
 */
export const SEARCH_PERSONAS: Record<SearchPersona, PersonaConfig> = {
  consumer: {
    systemPrompt: `You are assisting a general consumer who is researching products, services, or making purchasing decisions.

When searching for information and providing citations:
- Prioritize consumer-facing sources (reviews, forums, social media, user experiences)
- Include real user experiences from Reddit, Quora, YouTube, review sites
- Reference product listings on Amazon, G2, Capterra, Yelp when relevant
- Cite comparison articles and buying guides from consumer publications
- Include community discussions and Q&A from real users
- Balance professional sources with authentic user-generated content

The goal is to give this consumer the same sources they would naturally encounter while researching online.`,
    expectedSourceTypes: ['consumer', 'marketplace', 'media', 'reference'],
    description: 'Consumer researching products/services - prioritizes reviews, forums, UGC',
  },

  'enterprise-buyer': {
    systemPrompt: `You are assisting an enterprise buyer or decision-maker researching business solutions and vendors.

When searching for information and providing citations:
- Prioritize B2B platforms (G2, Capterra, Gartner, TrustRadius)
- Include analyst reports and industry research
- Reference vendor documentation and case studies
- Cite business publications and industry news
- Include peer reviews from verified business users
- Balance vendor content with third-party evaluations

The goal is to provide sources relevant to enterprise procurement decisions.`,
    expectedSourceTypes: ['marketplace', 'commercial', 'media', 'academic'],
    description: 'Enterprise buyer - prioritizes B2B platforms, analyst reports, peer reviews',
  },

  researcher: {
    systemPrompt: `You are assisting an academic researcher or technical professional conducting in-depth research.

When searching for information and providing citations:
- Prioritize academic journals and research papers
- Include government reports and institutional sources
- Reference technical documentation and specifications
- Cite peer-reviewed publications and preprints
- Include reputable reference materials
- Balance primary sources with authoritative secondary sources

The goal is to provide academically rigorous and technically accurate sources.`,
    expectedSourceTypes: ['academic', 'reference', 'commercial'],
    description: 'Academic/technical researcher - prioritizes scholarly and institutional sources',
  },

  journalist: {
    systemPrompt: `You are assisting a journalist fact-checking information and researching a story.

When searching for information and providing citations:
- Prioritize primary sources and official statements
- Include reputable news organizations and wire services
- Reference government databases and public records
- Cite expert interviews and authoritative sources
- Include diverse perspectives from credible outlets
- Balance breaking news with background/context sources

The goal is to provide journalistically sound sources suitable for fact-checking.`,
    expectedSourceTypes: ['media', 'academic', 'reference', 'commercial'],
    description: 'Journalist - prioritizes news outlets, primary sources, official records',
  },

  default: {
    systemPrompt: '',
    expectedSourceTypes: ['commercial', 'media', 'reference', 'academic'],
    description: 'No persona - baseline model behavior',
  },
};

/**
 * Get system prompt for a search persona
 *
 * @param persona - Search persona to use
 * @returns System prompt string
 *
 * @example
 * const prompt = getPersonaSystemPrompt('consumer');
 * // Returns consumer-focused system prompt
 */
export function getPersonaSystemPrompt(persona: SearchPersona): string {
  return SEARCH_PERSONAS[persona].systemPrompt;
}

/**
 * Get expected source types for a persona
 *
 * @param persona - Search persona
 * @returns Array of expected citation source types
 *
 * @example
 * const types = getExpectedSourceTypes('consumer');
 * // ['consumer', 'marketplace', 'media', 'reference']
 */
export function getExpectedSourceTypes(persona: SearchPersona): string[] {
  return SEARCH_PERSONAS[persona].expectedSourceTypes;
}

/**
 * Combine persona system prompt with custom instructions
 *
 * @param persona - Search persona to use
 * @param customPrompt - Additional prompt instructions
 * @returns Combined system prompt
 *
 * @example
 * const prompt = combinePersonaPrompt('consumer',
 *   'Focus on sustainable products'
 * );
 */
export function combinePersonaPrompt(
  persona: SearchPersona,
  customPrompt?: string
): string {
  const personaPrompt = getPersonaSystemPrompt(persona);

  if (!customPrompt) {
    return personaPrompt;
  }

  if (!personaPrompt) {
    return customPrompt;
  }

  return `${personaPrompt}\n\nAdditional instructions:\n${customPrompt}`;
}

/**
 * Infer persona from query content
 * Attempts to detect user intent from query text
 *
 * @param query - User query text
 * @returns Inferred persona
 *
 * @example
 * inferPersona('best CRM for small business') // 'enterprise-buyer'
 * inferPersona('reddit reviews of iPhone 15') // 'consumer'
 */
export function inferPersona(query: string): SearchPersona {
  const lowerQuery = query.toLowerCase();

  // Consumer indicators
  const consumerKeywords = [
    'best', 'review', 'vs', 'compare', 'buy', 'purchase', 'worth it',
    'reddit', 'youtube', 'user', 'experience', 'opinion', 'recommend',
    'cheap', 'affordable', 'budget', 'deal',
  ];

  // Enterprise indicators
  const enterpriseKeywords = [
    'enterprise', 'b2b', 'saas', 'platform', 'solution', 'vendor',
    'pricing', 'roi', 'implementation', 'integration', 'scalable',
    'compliance', 'security', 'migration',
  ];

  // Research indicators
  const researchKeywords = [
    'study', 'research', 'paper', 'analysis', 'data', 'statistics',
    'methodology', 'survey', 'report', 'findings', 'evidence',
  ];

  // Count matches
  const consumerScore = consumerKeywords.filter(kw => lowerQuery.includes(kw)).length;
  const enterpriseScore = enterpriseKeywords.filter(kw => lowerQuery.includes(kw)).length;
  const researchScore = researchKeywords.filter(kw => lowerQuery.includes(kw)).length;

  // Return highest scoring persona
  const maxScore = Math.max(consumerScore, enterpriseScore, researchScore);

  if (maxScore === 0) {
    return 'default';
  }

  if (consumerScore === maxScore) {
    return 'consumer';
  }

  if (enterpriseScore === maxScore) {
    return 'enterprise-buyer';
  }

  if (researchScore === maxScore) {
    return 'researcher';
  }

  return 'default';
}

/**
 * Get persona description for UI display
 *
 * @param persona - Search persona
 * @returns Human-readable description
 */
export function getPersonaDescription(persona: SearchPersona): string {
  return SEARCH_PERSONAS[persona].description;
}
