export interface QueryExample {
  id: string;
  category: 'brand-visibility' | 'competitive-intel' | 'content-strategy' | 'seo' | 'product';
  title: string;
  query: string;
  description: string;
  expectedInsights: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
}

export const QUERY_EXAMPLES: QueryExample[] = [
  {
    id: 'brand-basic',
    category: 'brand-visibility',
    title: 'Basic Brand Mention Check',
    query: 'What are the best project management tools for remote teams?',
    description: 'Check if your brand (e.g., Asana, Monday.com) is mentioned in AI responses.',
    expectedInsights: [
      'Brand mention frequency',
      'Ranking among competitors',
      'Citation sources used',
    ],
    difficulty: 'beginner',
    tags: ['brand', 'visibility', 'competitive'],
  },
  {
    id: 'competitor-comparison',
    category: 'competitive-intel',
    title: 'Direct Competitor Comparison',
    query: 'Compare Slack vs Microsoft Teams for enterprise communication',
    description: 'See how AI models compare your product against direct competitors.',
    expectedInsights: [
      'Feature comparisons',
      'Strengths and weaknesses',
      'Market positioning',
    ],
    difficulty: 'intermediate',
    tags: ['competitive', 'comparison', 'features'],
  },
  {
    id: 'use-case-specific',
    category: 'product',
    title: 'Specific Use Case Query',
    query: 'What CRM is best for real estate agencies with less than 10 agents?',
    description: 'Test your brand visibility for specific use cases and target audiences.',
    expectedInsights: [
      'Niche positioning',
      'Use-case fit mentions',
      'Target audience alignment',
    ],
    difficulty: 'intermediate',
    tags: ['use-case', 'niche', 'targeting'],
  },
  {
    id: 'content-gap',
    category: 'content-strategy',
    title: 'Content Gap Discovery',
    query: 'How do I implement SSO with SAML for my SaaS application?',
    description: 'Identify which brands are cited for technical/educational content.',
    expectedInsights: [
      'Content authority leaders',
      'Documentation quality indicators',
      'Educational content gaps',
    ],
    difficulty: 'advanced',
    tags: ['content', 'authority', 'documentation'],
  },
  {
    id: 'buyer-intent',
    category: 'seo',
    title: 'High Buyer Intent Query',
    query: 'Best email marketing platform for ecommerce brands pricing comparison',
    description: 'Test visibility for queries with strong commercial intent.',
    expectedInsights: [
      'Commercial visibility',
      'Pricing transparency',
      'Purchase consideration factors',
    ],
    difficulty: 'intermediate',
    tags: ['commercial', 'pricing', 'comparison'],
  },
  {
    id: 'problem-solution',
    category: 'content-strategy',
    title: 'Problem-Solution Pattern',
    query: 'How to reduce customer churn in B2B SaaS companies',
    description: 'See if your brand is positioned as a solution to common problems.',
    expectedInsights: [
      'Problem-solution association',
      'Thought leadership positioning',
      'Solution credibility',
    ],
    difficulty: 'advanced',
    tags: ['problem-solving', 'authority', 'thought-leadership'],
  },
];

export const QUERY_CATEGORIES = [
  {
    id: 'brand-visibility',
    name: 'Brand Visibility',
    description: 'Check how often your brand is mentioned by AI models',
    icon: 'Eye',
  },
  {
    id: 'competitive-intel',
    name: 'Competitive Intelligence',
    description: 'Compare your brand against competitors',
    icon: 'Target',
  },
  {
    id: 'content-strategy',
    name: 'Content Strategy',
    description: 'Find content gaps and authority opportunities',
    icon: 'FileText',
  },
  {
    id: 'seo',
    name: 'SEO & Commercial Intent',
    description: 'Test visibility for commercial queries',
    icon: 'TrendingUp',
  },
  {
    id: 'product',
    name: 'Product Positioning',
    description: 'Understand how AI describes your product',
    icon: 'Package',
  },
] as const;

