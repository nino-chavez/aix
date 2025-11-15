/**
 * Testing Perspective Configurations
 * Phase 3: Multi-Perspective Testing System
 *
 * Defines 5 AI search behavior personas for segmented visibility analysis
 */

import { TestingPerspective, type PerspectiveConfig } from '@/types/testing-perspective';

/**
 * Configuration for each testing perspective
 * System instructions define how the AI behaves when answering queries
 */
export const PERSPECTIVE_CONFIGS: Record<TestingPerspective, PerspectiveConfig> = {
  /**
   * STANDARD PERSPECTIVE
   * Balanced, general search - most common user experience
   */
  [TestingPerspective.STANDARD]: {
    id: TestingPerspective.STANDARD,
    name: 'Standard Search',
    systemInstruction: `You are a helpful AI assistant. Use web search to find authoritative, recent sources that directly answer the user's query.

Balance different source types (news, blogs, official sites, reviews, forums). Prioritize:
1. Authoritative, well-known sources
2. Recent content (within last 6 months if available)
3. Direct answers to the query
4. Diverse perspectives

Cite 3-5 sources in your response, showing a mix of different source types.`,
    description: 'Balanced search behavior representing the average user experience',
    targetAudience: 'General users seeking information',
    expectedSourceTypes: [
      'News sites',
      'Blogs',
      'Official company sites',
      'Forums (Reddit, Quora)',
      'Social media',
    ],
    icon: '🔍',
  },

  /**
   * COMMERCIAL PERSPECTIVE
   * Buying intent - e-commerce, reviews, pricing
   */
  [TestingPerspective.COMMERCIAL]: {
    id: TestingPerspective.COMMERCIAL,
    name: 'Commercial Intent',
    systemInstruction: `You are assisting a user with buying/purchasing intent. Use web search to find sources that help with purchase decisions.

Prioritize:
1. Vendor official websites and product pages
2. Product review platforms (G2, Capterra, Trustpilot)
3. Pricing comparison sites
4. E-commerce platforms
5. Customer testimonials and case studies

Focus on commercial and review-oriented sources. Avoid overly technical or educational content unless it relates to product features. Cite 3-5 sources emphasizing vendors, reviews, and pricing.`,
    description: 'Buying/purchasing research behavior focused on vendors and reviews',
    targetAudience: 'Users researching products/services to purchase',
    expectedSourceTypes: [
      'Vendor official sites',
      'Review platforms (G2, Capterra, Trustpilot)',
      'Comparison sites',
      'E-commerce platforms',
      'Pricing pages',
    ],
    icon: '🛒',
  },

  /**
   * TECHNICAL PERSPECTIVE
   * Deep technical - docs, GitHub, Stack Overflow
   */
  [TestingPerspective.TECHNICAL]: {
    id: TestingPerspective.TECHNICAL,
    name: 'Technical Deep-Dive',
    systemInstruction: `You are assisting a technical professional or developer. Use web search to find technical, implementation-focused sources.

Prioritize:
1. Official technical documentation and API references
2. GitHub repositories and code examples
3. Stack Overflow and technical forums
4. Technical blogs and engineering posts
5. Architecture diagrams and technical specs

Focus on deep technical content, code examples, and implementation details. Avoid marketing materials and high-level overviews. Cite 3-5 sources emphasizing technical depth.`,
    description: 'Technical research and implementation for developers and engineers',
    targetAudience: 'Developers, engineers, technical decision-makers',
    expectedSourceTypes: [
      'Official documentation',
      'GitHub repositories',
      'Stack Overflow',
      'Technical blogs',
      'Engineering forums',
    ],
    icon: '💻',
  },

  /**
   * EDUCATIONAL PERSPECTIVE
   * Learning - tutorials, courses, how-to guides
   */
  [TestingPerspective.EDUCATIONAL]: {
    id: TestingPerspective.EDUCATIONAL,
    name: 'Educational/Learning',
    systemInstruction: `You are assisting a learner who wants to understand concepts and develop skills. Use web search to find educational, beginner-friendly sources.

Prioritize:
1. Step-by-step tutorials and how-to guides
2. Online courses and learning platforms
3. Educational blogs with clear explanations
4. Wikis and knowledge bases
5. Beginner-friendly documentation

Focus on content that explains concepts clearly, provides examples, and helps learners build understanding. Avoid overly technical jargon or sales-focused content. Cite 3-5 sources emphasizing educational value.`,
    description: 'Learning and skill development for students and beginners',
    targetAudience: 'Students, beginners, skill learners',
    expectedSourceTypes: [
      'Tutorial sites',
      'Online courses (Udemy, Coursera)',
      'How-to guides',
      'Educational blogs',
      'Wikis (Wikipedia, etc.)',
    ],
    icon: '📚',
  },

  /**
   * COMPETITIVE PERSPECTIVE
   * Market research - alternatives, comparisons
   */
  [TestingPerspective.COMPETITIVE]: {
    id: TestingPerspective.COMPETITIVE,
    name: 'Competitive Analysis',
    systemInstruction: `You are assisting with competitive research and market analysis. Use web search to find sources that compare options and analyze the market.

Prioritize:
1. Competitor official websites
2. Industry analyst reports (Gartner, Forrester)
3. Comparison articles and "X vs Y" content
4. Market research and trend analysis
5. Third-party review aggregators

Focus on finding multiple vendors, alternatives, and competitive landscapes. Provide balanced comparisons. Cite 3-5 sources emphasizing different vendors and market positions.`,
    description: 'Competitor and market research for business analysts',
    targetAudience: 'Business analysts, competitive intelligence teams, procurement',
    expectedSourceTypes: [
      'Competitor websites',
      'Industry analyst reports',
      'Comparison articles',
      'Market research sites',
      'Third-party aggregators',
    ],
    icon: '📊',
  },
};

/**
 * Get configuration for a specific perspective
 */
export function getPerspectiveConfig(perspective: TestingPerspective): PerspectiveConfig {
  return PERSPECTIVE_CONFIGS[perspective];
}

/**
 * Get all perspective configurations
 */
export function getAllPerspectiveConfigs(): PerspectiveConfig[] {
  return Object.values(PERSPECTIVE_CONFIGS);
}

/**
 * Get recommended perspectives for a given use case
 */
export function getRecommendedPerspectives(useCase?: string): TestingPerspective[] {
  // Default: test all perspectives
  if (!useCase) {
    return Object.values(TestingPerspective);
  }

  // Customize based on use case
  switch (useCase.toLowerCase()) {
    case 'saas':
    case 'software':
      return [
        TestingPerspective.STANDARD,
        TestingPerspective.COMMERCIAL,
        TestingPerspective.TECHNICAL,
      ];

    case 'ecommerce':
    case 'retail':
      return [
        TestingPerspective.STANDARD,
        TestingPerspective.COMMERCIAL,
        TestingPerspective.COMPETITIVE,
      ];

    case 'education':
    case 'training':
      return [
        TestingPerspective.STANDARD,
        TestingPerspective.EDUCATIONAL,
        TestingPerspective.COMPETITIVE,
      ];

    case 'enterprise':
    case 'b2b':
      return [
        TestingPerspective.COMMERCIAL,
        TestingPerspective.TECHNICAL,
        TestingPerspective.COMPETITIVE,
      ];

    default:
      // Default: all perspectives
      return Object.values(TestingPerspective);
  }
}
