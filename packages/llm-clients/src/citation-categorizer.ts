/**
 * Citation source type categorization
 * Categorizes citations by source type without filtering
 */

import type { CitationSourceType } from './llm-client-base';

/**
 * Domain patterns for citation categorization
 * Based on research of consumer vs commercial vs academic citation patterns
 */
const DOMAIN_PATTERNS = {
  consumer: [
    // Social & Forums
    'reddit.com',
    'quora.com',
    'stackoverflow.com',
    'stackexchange.com',
    'discord.com',
    'twitter.com',
    'x.com',
    'facebook.com',
    'linkedin.com',
    'medium.com',
    'substack.com',
    // Reviews & Ratings
    'yelp.com',
    'tripadvisor.com',
    'trustpilot.com',
    'glassdoor.com',
    'indeed.com',
    'productreview.com.au',
    'consumeraffairs.com',
    // User Content
    'youtube.com',
    'youtu.be',
    'vimeo.com',
    'tiktok.com',
    'instagram.com',
    'pinterest.com',
  ],

  marketplace: [
    // E-commerce
    'amazon.com',
    'ebay.com',
    'etsy.com',
    'walmart.com',
    'target.com',
    'bestbuy.com',
    // Software Reviews
    'g2.com',
    'capterra.com',
    'gartner.com',
    'trustradius.com',
    'softwareadvice.com',
    'getapp.com',
  ],

  academic: [
    // Education
    '.edu',
    '.ac.uk',
    '.edu.au',
    // Government
    '.gov',
    '.gov.uk',
    '.gc.ca',
    // Research
    'scholar.google',
    'arxiv.org',
    'researchgate.net',
    'academia.edu',
    'jstor.org',
    'sciencedirect.com',
    'pubmed.ncbi.nlm.nih.gov',
    'nih.gov',
    'nature.com',
    'springer.com',
    'wiley.com',
  ],

  media: [
    // Major News
    'nytimes.com',
    'washingtonpost.com',
    'wsj.com',
    'reuters.com',
    'apnews.com',
    'bbc.com',
    'cnn.com',
    'theguardian.com',
    'bloomberg.com',
    'ft.com',
    // Tech News
    'techcrunch.com',
    'theverge.com',
    'wired.com',
    'arstechnica.com',
    'zdnet.com',
    'cnet.com',
    'engadget.com',
    // Business News
    'forbes.com',
    'fortune.com',
    'businessinsider.com',
    'cnbc.com',
    'marketwatch.com',
  ],

  reference: [
    'wikipedia.org',
    'wikimedia.org',
    'britannica.com',
    'dictionary.com',
    'merriam-webster.com',
    'investopedia.com',
  ],

  commercial: [
    // Documentation
    'docs.microsoft.com',
    'developer.mozilla.org',
    'github.com',
    'gitlab.com',
    // Blogs
    'dev.to',
    'hashnode.com',
    'hackernoon.com',
  ],
};

/**
 * Categorize a citation by its domain
 *
 * @param domain - Domain to categorize (e.g., 'reddit.com')
 * @returns Citation source type
 *
 * @example
 * categorizeCitation('reddit.com') // 'consumer'
 * categorizeCitation('forbes.com') // 'media'
 * categorizeCitation('stanford.edu') // 'academic'
 */
export function categorizeCitation(domain: string): CitationSourceType {
  const lowerDomain = domain.toLowerCase();

  // Check each category
  for (const [category, patterns] of Object.entries(DOMAIN_PATTERNS)) {
    for (const pattern of patterns) {
      if (lowerDomain.includes(pattern)) {
        return category as CitationSourceType;
      }
    }
  }

  return 'unknown';
}

/**
 * Get citation category statistics
 *
 * @param domains - Array of domains to categorize
 * @returns Statistics by category
 *
 * @example
 * getCitationStats(['reddit.com', 'forbes.com', 'stanford.edu'])
 * // { consumer: 1, media: 1, academic: 1, total: 3 }
 */
export function getCitationStats(domains: string[]): Record<CitationSourceType | 'total', number> {
  const stats: Record<string, number> = {
    consumer: 0,
    commercial: 0,
    academic: 0,
    marketplace: 0,
    media: 0,
    reference: 0,
    unknown: 0,
    total: domains.length,
  };

  for (const domain of domains) {
    const category = categorizeCitation(domain);
    stats[category]++;
  }

  return stats;
}

/**
 * Get user-friendly description of citation source type
 *
 * @param sourceType - Citation source type
 * @returns Human-readable description
 */
export function getCitationTypeDescription(sourceType: CitationSourceType): string {
  const descriptions: Record<CitationSourceType, string> = {
    consumer: 'User-generated content (forums, reviews, social media)',
    commercial: 'Commercial sites (blogs, company sites, documentation)',
    academic: 'Academic and government sources (research, institutions)',
    marketplace: 'E-commerce and software review platforms',
    media: 'News outlets and journalism',
    reference: 'Reference materials (encyclopedias, dictionaries)',
    unknown: 'Other sources',
  };

  return descriptions[sourceType];
}

/**
 * Get recommended weighting for citation types based on use case
 *
 * @param useCase - Analysis use case
 * @returns Weight multipliers by source type
 */
export function getCitationWeights(useCase: 'consumer' | 'enterprise' | 'research'): Record<CitationSourceType, number> {
  const weights = {
    consumer: {
      consumer: 3,      // Highest weight - what consumers actually see
      marketplace: 2.5, // Product info consumers trust
      media: 2,         // News/reviews consumers read
      commercial: 1.5,  // Commercial content
      reference: 1,     // General reference
      academic: 0.5,    // Least relevant for consumer behavior
      unknown: 1,
    },
    enterprise: {
      marketplace: 3,   // G2, Capterra - key for B2B
      media: 2.5,       // Industry news/analysis
      commercial: 2,    // Vendor content
      academic: 2,      // Research/whitepapers
      consumer: 1.5,    // User reviews
      reference: 1,
      unknown: 1,
    },
    research: {
      academic: 3,      // Primary sources
      media: 2,         // Journalism
      reference: 2,     // Encyclopedic
      commercial: 1.5,
      marketplace: 1,
      consumer: 1,
      unknown: 0.5,
    },
  };

  return weights[useCase];
}
