/**
 * GA4 Integration Service
 * Feature 8: ROI Tracking & Attribution
 *
 * Integrates with Google Analytics 4 to track AI-referred traffic,
 * conversions, and revenue attribution.
 */

import type {
  GA4IntegrationInput,
  GA4IntegrationResult,
  AIReferralSource,
  AIReferredTraffic,
  GA4TrafficMetrics,
} from '@/types/roi-tracking';

/**
 * AI referral source patterns
 * Used to identify AI-referred traffic in GA4 source/medium data
 */
const AI_REFERRAL_PATTERNS: Record<AIReferralSource, { domains: string[]; keywords: string[] }> = {
  chatgpt: {
    domains: ['chat.openai.com', 'openai.com'],
    keywords: ['chatgpt', 'openai'],
  },
  claude: {
    domains: ['claude.ai', 'anthropic.com'],
    keywords: ['claude', 'anthropic'],
  },
  gemini: {
    domains: ['gemini.google.com', 'bard.google.com'],
    keywords: ['gemini', 'bard', 'google ai'],
  },
  perplexity: {
    domains: ['perplexity.ai', 'www.perplexity.ai'],
    keywords: ['perplexity'],
  },
  'bing-chat': {
    domains: ['bing.com'],
    keywords: ['bing chat', 'copilot', 'bing ai'],
  },
  bard: {
    domains: ['bard.google.com'],
    keywords: ['bard'],
  },
  'you-chat': {
    domains: ['you.com'],
    keywords: ['you.com', 'youchat'],
  },
  other: {
    domains: [],
    keywords: ['ai', 'assistant', 'llm'],
  },
};

/**
 * Identify AI referral source from GA4 source data
 * NOTE: Currently not used but available for future enhancements
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function identifyAISource(source: string, medium: string, referrer: string): AIReferralSource | null {
  const lowerSource = source.toLowerCase();
  const lowerMedium = medium.toLowerCase();
  const lowerReferrer = referrer.toLowerCase();

  // Check each AI source pattern
  for (const [aiSource, patterns] of Object.entries(AI_REFERRAL_PATTERNS)) {
    // Check domain matches
    for (const domain of patterns.domains) {
      if (lowerSource.includes(domain) || lowerReferrer.includes(domain)) {
        return aiSource as AIReferralSource;
      }
    }

    // Check keyword matches
    for (const keyword of patterns.keywords) {
      if (lowerSource.includes(keyword) || lowerMedium.includes(keyword)) {
        return aiSource as AIReferralSource;
      }
    }
  }

  return null;
}

/**
 * Get display name for AI referral source
 */
function getAISourceName(source: AIReferralSource): string {
  const names: Record<AIReferralSource, string> = {
    chatgpt: 'ChatGPT',
    claude: 'Claude',
    gemini: 'Gemini',
    perplexity: 'Perplexity',
    'bing-chat': 'Bing Chat (Copilot)',
    bard: 'Bard',
    'you-chat': 'You.com',
    other: 'Other AI',
  };

  return names[source];
}

/**
 * Calculate empty traffic metrics
 * NOTE: Currently not used but available for future enhancements
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function createEmptyMetrics(): GA4TrafficMetrics {
  return {
    sessions: 0,
    users: 0,
    pageviews: 0,
    avgSessionDuration: 0,
    bounceRate: 0,
    conversions: 0,
    conversionRate: 0,
    revenue: 0,
    revenuePerSession: 0,
    revenuePerUser: 0,
  };
}

/**
 * Fetch GA4 traffic data
 *
 * NOTE: This is a SIMPLIFIED IMPLEMENTATION for demonstration.
 * In production, you would use the official Google Analytics Data API:
 * https://www.npmjs.com/package/@google-analytics/data
 *
 * Example with official client:
 * ```typescript
 * import { BetaAnalyticsDataClient } from '@google-analytics/data';
 *
 * const analyticsDataClient = new BetaAnalyticsDataClient({
 *   credentials: JSON.parse(credentialsJson)
 * });
 *
 * const [response] = await analyticsDataClient.runReport({
 *   property: `properties/${propertyId}`,
 *   dateRanges: [{ startDate, endDate }],
 *   dimensions: [
 *     { name: 'sessionSource' },
 *     { name: 'sessionMedium' },
 *     { name: 'pageReferrer' }
 *   ],
 *   metrics: [
 *     { name: 'sessions' },
 *     { name: 'activeUsers' },
 *     { name: 'screenPageViews' },
 *     { name: 'averageSessionDuration' },
 *     { name: 'bounceRate' },
 *     { name: 'conversions' },
 *     { name: 'totalRevenue' }
 *   ]
 * });
 * ```
 */
async function fetchGA4Data(
  input: GA4IntegrationInput
): Promise<{
  totalMetrics: GA4TrafficMetrics;
  aiSourceMetrics: Map<AIReferralSource, GA4TrafficMetrics>;
  organicMetrics: GA4TrafficMetrics;
  directMetrics: GA4TrafficMetrics;
}> {
  const { ga4Config, dateRange } = input;

  // TODO: Implement actual GA4 API call
  // For now, return mock data for testing

  // In production:
  // 1. Initialize GA4 client with credentials
  // 2. Fetch traffic data using runReport API
  // 3. Parse dimensions and metrics
  // 4. Classify traffic by source type
  // 5. Aggregate metrics by AI source

  console.log('[GA4Integration] Fetching data for:', {
    propertyId: ga4Config.propertyId,
    dateRange: {
      start: dateRange?.start || 'default',
      end: dateRange?.end || 'default',
    },
  });

  // Mock implementation for development
  const totalMetrics: GA4TrafficMetrics = {
    sessions: 10000,
    users: 7500,
    pageviews: 25000,
    avgSessionDuration: 180,
    bounceRate: 45,
    conversions: 500,
    conversionRate: 5,
    revenue: 50000,
    revenuePerSession: 5,
    revenuePerUser: 6.67,
  };

  const aiSourceMetrics = new Map<AIReferralSource, GA4TrafficMetrics>([
    [
      'chatgpt',
      {
        sessions: 800,
        users: 650,
        pageviews: 2000,
        avgSessionDuration: 240,
        bounceRate: 35,
        conversions: 60,
        conversionRate: 7.5,
        revenue: 6000,
        revenuePerSession: 7.5,
        revenuePerUser: 9.23,
      },
    ],
    [
      'perplexity',
      {
        sessions: 500,
        users: 400,
        pageviews: 1200,
        avgSessionDuration: 200,
        bounceRate: 40,
        conversions: 35,
        conversionRate: 7,
        revenue: 3500,
        revenuePerSession: 7,
        revenuePerUser: 8.75,
      },
    ],
    [
      'gemini',
      {
        sessions: 300,
        users: 240,
        pageviews: 750,
        avgSessionDuration: 190,
        bounceRate: 42,
        conversions: 20,
        conversionRate: 6.67,
        revenue: 2000,
        revenuePerSession: 6.67,
        revenuePerUser: 8.33,
      },
    ],
  ]);

  const organicMetrics: GA4TrafficMetrics = {
    sessions: 6000,
    users: 4500,
    pageviews: 15000,
    avgSessionDuration: 150,
    bounceRate: 50,
    conversions: 300,
    conversionRate: 5,
    revenue: 30000,
    revenuePerSession: 5,
    revenuePerUser: 6.67,
  };

  const directMetrics: GA4TrafficMetrics = {
    sessions: 2400,
    users: 1800,
    pageviews: 6000,
    avgSessionDuration: 200,
    bounceRate: 40,
    conversions: 85,
    conversionRate: 3.54,
    revenue: 8500,
    revenuePerSession: 3.54,
    revenuePerUser: 4.72,
  };

  return {
    totalMetrics,
    aiSourceMetrics,
    organicMetrics,
    directMetrics,
  };
}

/**
 * Aggregate metrics from map
 */
function aggregateMetrics(metricsMap: Map<AIReferralSource, GA4TrafficMetrics>): GA4TrafficMetrics {
  let totalSessions = 0;
  let totalUsers = 0;
  let totalPageviews = 0;
  let totalSessionDuration = 0;
  let totalBounceRate = 0;
  let totalConversions = 0;
  let totalRevenue = 0;

  let count = 0;

  for (const metrics of metricsMap.values()) {
    totalSessions += metrics.sessions;
    totalUsers += metrics.users;
    totalPageviews += metrics.pageviews;
    totalSessionDuration += metrics.avgSessionDuration;
    totalBounceRate += metrics.bounceRate;
    totalConversions += metrics.conversions;
    totalRevenue += metrics.revenue;
    count++;
  }

  const avgSessionDuration = count > 0 ? totalSessionDuration / count : 0;
  const avgBounceRate = count > 0 ? totalBounceRate / count : 0;
  const conversionRate = totalSessions > 0 ? (totalConversions / totalSessions) * 100 : 0;
  const revenuePerSession = totalSessions > 0 ? totalRevenue / totalSessions : 0;
  const revenuePerUser = totalUsers > 0 ? totalRevenue / totalUsers : 0;

  return {
    sessions: totalSessions,
    users: totalUsers,
    pageviews: totalPageviews,
    avgSessionDuration: Math.round(avgSessionDuration),
    bounceRate: Math.round(avgBounceRate),
    conversions: totalConversions,
    conversionRate: Math.round(conversionRate * 100) / 100,
    revenue: totalRevenue,
    revenuePerSession: Math.round(revenuePerSession * 100) / 100,
    revenuePerUser: Math.round(revenuePerUser * 100) / 100,
  };
}

/**
 * Integrate with GA4 to fetch AI-referred traffic metrics
 *
 * @param input GA4 integration input with config and date range
 * @returns GA4 integration result with traffic breakdown
 */
export async function integrateGA4(input: GA4IntegrationInput): Promise<GA4IntegrationResult> {
  const { organizationId, dateRange } = input;

  // Set default date range (last 30 days)
  const now = new Date();
  const defaultEnd = now;
  const defaultStart = new Date(now);
  defaultStart.setDate(defaultStart.getDate() - 30);

  const start = dateRange?.start || defaultStart;
  const end = dateRange?.end || defaultEnd;

  // Fetch GA4 data
  const { totalMetrics, aiSourceMetrics, organicMetrics, directMetrics } = await fetchGA4Data(input);

  // Aggregate AI metrics
  const aiTotalMetrics = aggregateMetrics(aiSourceMetrics);

  // Calculate AI traffic share
  const aiShare = totalMetrics.sessions > 0 ? (aiTotalMetrics.sessions / totalMetrics.sessions) * 100 : 0;

  // Build AI traffic breakdown
  const aiTrafficBySource: AIReferredTraffic[] = [];

  for (const [source, metrics] of aiSourceMetrics.entries()) {
    const share = aiTotalMetrics.sessions > 0 ? (metrics.sessions / aiTotalMetrics.sessions) * 100 : 0;

    // Calculate month-over-month change (mock for now)
    // In production, fetch previous period data and compare
    const monthOverMonthChange = Math.random() * 50 - 10; // Mock: -10% to +40%

    aiTrafficBySource.push({
      source,
      sourceName: getAISourceName(source),
      metrics,
      share: Math.round(share * 100) / 100,
      monthOverMonthChange: Math.round(monthOverMonthChange * 100) / 100,
    });
  }

  // Sort by sessions (descending)
  aiTrafficBySource.sort((a, b) => b.metrics.sessions - a.metrics.sessions);

  const result: GA4IntegrationResult = {
    organizationId,
    dateRange: {
      start,
      end,
    },
    totalTraffic: totalMetrics,
    aiTraffic: {
      total: aiTotalMetrics,
      bySource: aiTrafficBySource,
      share: Math.round(aiShare * 100) / 100,
    },
    organicTraffic: organicMetrics,
    directTraffic: directMetrics,
    analyzedAt: new Date(),
  };

  return result;
}

/**
 * Test GA4 connection
 *
 * @param input GA4 integration input
 * @returns Success flag and error message (if any)
 */
export async function testGA4Connection(input: GA4IntegrationInput): Promise<{
  success: boolean;
  error?: string;
  propertyName?: string;
}> {
  try {
    // TODO: Implement actual GA4 connection test
    // For now, validate config structure

    const { ga4Config } = input;

    if (!ga4Config.propertyId) {
      return {
        success: false,
        error: 'Missing property ID',
      };
    }

    if (!ga4Config.measurementId) {
      return {
        success: false,
        error: 'Missing measurement ID',
      };
    }

    // Mock successful connection
    return {
      success: true,
      propertyName: `Property ${ga4Config.propertyId}`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
