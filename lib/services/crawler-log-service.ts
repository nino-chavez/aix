/**
 * Crawler Log Service
 * Phase 8: Source Intelligence - Week 4
 *
 * Track and analyze actual AI crawler visits and behavior patterns
 */

import { createClient } from '@/lib/supabase/server';
import type {
  CrawlerLog,
  CrawlerLogRow,
  CrawlerLogInput,
  CrawlerAnalytics,
  CrawlerPattern,
  CrawlerType,
  CrawlerAnalyticsInput,
} from '@/types/crawler-backlink-analysis';
import {
  mapRowToCrawlerLog,
  detectCrawlerType,
  createCrawlerBacklinkError,
} from '@/types/crawler-backlink-analysis';

// =====================================================
// Crawler Log CRUD
// =====================================================

/**
 * Create crawler log
 */
export async function createCrawlerLog(input: CrawlerLogInput): Promise<CrawlerLog> {
  const supabase = await createClient();

  console.log('[Crawler Log] Creating crawler log:', input.domain, input.urlPath);

  // Detect crawler type from User-Agent
  const crawlerType = detectCrawlerType(input.userAgent);

  const { data, error } = await supabase
    .from('crawler_logs')
    .insert({
      organization_id: input.organizationId,
      domain: input.domain,
      crawler_type: crawlerType,
      user_agent: input.userAgent,
      ip_address: input.ipAddress,
      url_path: input.urlPath,
      http_method: input.httpMethod || 'GET',
      status_code: input.statusCode,
      response_time_ms: input.responseTimeMs,
      crawled_at: input.crawledAt || new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('[Crawler Log] Error creating crawler log:', error);
    throw createCrawlerBacklinkError('DATABASE_ERROR', `Failed to create crawler log: ${error.message}`);
  }

  return mapRowToCrawlerLog(data as CrawlerLogRow);
}

/**
 * Get crawler logs
 */
export async function listCrawlerLogs(input: {
  organizationId: string;
  domain?: string;
  crawlerType?: CrawlerType;
  dateRangeDays?: number;
  limit?: number;
}): Promise<CrawlerLog[]> {
  const supabase = await createClient();
  const { organizationId, domain, crawlerType, dateRangeDays = 30, limit = 1000 } = input;

  console.log('[Crawler Log] Listing crawler logs for:', organizationId);

  let query = supabase
    .from('crawler_logs')
    .select('*')
    .eq('organization_id', organizationId)
    .order('crawled_at', { ascending: false })
    .limit(limit);

  if (domain) {
    query = query.eq('domain', domain);
  }

  if (crawlerType) {
    query = query.eq('crawler_type', crawlerType);
  }

  if (dateRangeDays) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - dateRangeDays);
    query = query.gte('crawled_at', cutoffDate.toISOString());
  }

  const { data, error } = await query;

  if (error) {
    console.error('[Crawler Log] Error listing crawler logs:', error);
    throw createCrawlerBacklinkError('DATABASE_ERROR', `Failed to list crawler logs: ${error.message}`);
  }

  return (data as CrawlerLogRow[]).map(mapRowToCrawlerLog);
}

// =====================================================
// Crawler Analytics
// =====================================================

/**
 * Get crawler analytics (aggregate metrics)
 */
export async function getCrawlerAnalytics(input: CrawlerAnalyticsInput): Promise<CrawlerAnalytics> {
  const { organizationId, domain, dateRangeDays = 30 } = input;

  console.log('[Crawler Log] Analyzing crawler data for:', organizationId);

  // Get all crawler logs for period
  const logs = await listCrawlerLogs({
    organizationId,
    domain,
    dateRangeDays,
    limit: 10000,
  });

  if (logs.length === 0) {
    return {
      organizationId,
      domain,
      totalCrawls: 0,
      uniqueCrawlers: 0,
      uniquePages: 0,
      crawlerDistribution: [],
      crawlsLast7Days: 0,
      crawlsLast30Days: 0,
      averageCrawlsPerDay: 0,
      averageResponseTimeMs: 0,
      successRate: 0,
      errorRate: 0,
      topCrawledPages: [],
      topErrors: [],
      insights: ['No crawler activity detected in the selected period.'],
    };
  }

  // Calculate overall metrics
  const totalCrawls = logs.length;
  const uniqueCrawlers = new Set(logs.map((l) => l.crawlerType)).size;
  const uniquePages = new Set(logs.map((l) => l.urlPath)).size;

  // Crawler distribution
  const crawlerCounts = new Map<CrawlerType, { count: number; lastCrawl: string }>();
  for (const log of logs) {
    const existing = crawlerCounts.get(log.crawlerType);
    if (!existing || log.crawledAt > existing.lastCrawl) {
      crawlerCounts.set(log.crawlerType, {
        count: (existing?.count || 0) + 1,
        lastCrawl: log.crawledAt,
      });
    } else {
      crawlerCounts.set(log.crawlerType, {
        count: existing.count + 1,
        lastCrawl: existing.lastCrawl,
      });
    }
  }

  const crawlerDistribution = Array.from(crawlerCounts.entries())
    .map(([crawlerType, { count, lastCrawl }]) => ({
      crawlerType,
      crawlCount: count,
      percentage: Math.round((count / totalCrawls) * 100),
      lastCrawl,
    }))
    .sort((a, b) => b.crawlCount - a.crawlCount);

  // Temporal analysis
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const crawlsLast7Days = logs.filter((l) => new Date(l.crawledAt) >= sevenDaysAgo).length;
  const crawlsLast30Days = logs.filter((l) => new Date(l.crawledAt) >= thirtyDaysAgo).length;
  const averageCrawlsPerDay = Math.round(crawlsLast30Days / 30);

  // Performance metrics
  const logsWithResponseTime = logs.filter((l) => l.responseTimeMs !== undefined && l.responseTimeMs !== null);
  const averageResponseTimeMs =
    logsWithResponseTime.length > 0
      ? Math.round(
          logsWithResponseTime.reduce((sum, l) => sum + (l.responseTimeMs || 0), 0) / logsWithResponseTime.length
        )
      : 0;

  const logsWithStatusCode = logs.filter((l) => l.statusCode !== undefined && l.statusCode !== null);
  const successCount = logsWithStatusCode.filter((l) => l.statusCode! >= 200 && l.statusCode! < 300).length;
  const errorCount = logsWithStatusCode.filter((l) => l.statusCode! >= 400).length;

  const successRate =
    logsWithStatusCode.length > 0 ? Math.round((successCount / logsWithStatusCode.length) * 100) : 0;
  const errorRate = logsWithStatusCode.length > 0 ? Math.round((errorCount / logsWithStatusCode.length) * 100) : 0;

  // Popular pages
  const pageCounts = new Map<string, { count: number; crawlers: Set<CrawlerType> }>();
  for (const log of logs) {
    const existing = pageCounts.get(log.urlPath);
    if (existing) {
      existing.count++;
      existing.crawlers.add(log.crawlerType);
    } else {
      pageCounts.set(log.urlPath, {
        count: 1,
        crawlers: new Set([log.crawlerType]),
      });
    }
  }

  const topCrawledPages = Array.from(pageCounts.entries())
    .map(([urlPath, { count, crawlers }]) => ({
      urlPath,
      crawlCount: count,
      crawlers: Array.from(crawlers),
    }))
    .sort((a, b) => b.crawlCount - a.crawlCount)
    .slice(0, 10);

  // Error analysis
  const errorCounts = new Map<number, Set<string>>();
  for (const log of logs) {
    if (log.statusCode && log.statusCode >= 400) {
      const existing = errorCounts.get(log.statusCode);
      if (existing) {
        existing.add(log.urlPath);
      } else {
        errorCounts.set(log.statusCode, new Set([log.urlPath]));
      }
    }
  }

  const topErrors = Array.from(errorCounts.entries())
    .map(([statusCode, pages]) => ({
      statusCode,
      count: pages.size,
      pages: Array.from(pages).slice(0, 5),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Generate insights
  const insights = generateCrawlerInsights({
    totalCrawls,
    uniqueCrawlers,
    crawlsLast7Days,
    averageCrawlsPerDay,
    successRate,
    errorRate,
    crawlerDistribution,
    topErrors,
  });

  console.log('[Crawler Log] Analysis complete:', {
    totalCrawls,
    uniqueCrawlers,
    averageCrawlsPerDay,
  });

  return {
    organizationId,
    domain,
    totalCrawls,
    uniqueCrawlers,
    uniquePages,
    crawlerDistribution,
    crawlsLast7Days,
    crawlsLast30Days,
    averageCrawlsPerDay,
    averageResponseTimeMs,
    successRate,
    errorRate,
    topCrawledPages,
    topErrors,
    insights,
  };
}

/**
 * Analyze crawler pattern for specific crawler type
 */
export async function analyzeCrawlerPattern(
  organizationId: string,
  crawlerType: CrawlerType,
  dateRangeDays: number = 30
): Promise<CrawlerPattern> {
  console.log('[Crawler Log] Analyzing pattern for:', crawlerType);

  const logs = await listCrawlerLogs({
    organizationId,
    crawlerType,
    dateRangeDays,
    limit: 10000,
  });

  if (logs.length === 0) {
    return {
      crawlerType,
      crawlFrequency: 'irregular',
      averageCrawlInterval: 0,
      pagesPerSession: 0,
      maxDepth: 0,
      mostCrawledPaths: [],
      crawlTimes: [],
      successRate: 0,
      commonErrors: [],
    };
  }

  // Calculate crawl frequency
  const sortedLogs = logs.sort((a, b) => new Date(a.crawledAt).getTime() - new Date(b.crawledAt).getTime());
  const intervals: number[] = [];
  for (let i = 1; i < sortedLogs.length; i++) {
    const intervalMs = new Date(sortedLogs[i].crawledAt).getTime() - new Date(sortedLogs[i - 1].crawledAt).getTime();
    intervals.push(intervalMs / (1000 * 60 * 60)); // Convert to hours
  }
  const averageCrawlInterval = intervals.length > 0 ? intervals.reduce((a, b) => a + b, 0) / intervals.length : 0;

  let crawlFrequency: 'daily' | 'weekly' | 'monthly' | 'irregular' = 'irregular';
  if (averageCrawlInterval < 48) crawlFrequency = 'daily';
  else if (averageCrawlInterval < 14 * 24) crawlFrequency = 'weekly';
  else if (averageCrawlInterval < 60 * 24) crawlFrequency = 'monthly';

  // Calculate pages per session (simplified: count unique pages per day)
  const pagesPerSession = Math.round(logs.length / Math.max(dateRangeDays, 1));

  // Calculate max depth
  const depths = logs.map((l) => l.urlPath.split('/').length - 1);
  const maxDepth = Math.max(...depths, 0);

  // Most crawled paths
  const pathCounts = new Map<string, number>();
  for (const log of logs) {
    pathCounts.set(log.urlPath, (pathCounts.get(log.urlPath) || 0) + 1);
  }
  const mostCrawledPaths = Array.from(pathCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([path]) => path);

  // Crawl times (hour of day)
  const hourCounts = new Map<number, number>();
  for (const log of logs) {
    const hour = new Date(log.crawledAt).getUTCHours();
    hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
  }
  const crawlTimes = Array.from(hourCounts.entries())
    .map(([hour, crawlCount]) => ({ hour, crawlCount }))
    .sort((a, b) => a.hour - b.hour);

  // Success rate
  const logsWithStatus = logs.filter((l) => l.statusCode !== undefined && l.statusCode !== null);
  const successCount = logsWithStatus.filter((l) => l.statusCode! >= 200 && l.statusCode! < 300).length;
  const successRate = logsWithStatus.length > 0 ? Math.round((successCount / logsWithStatus.length) * 100) : 0;

  // Common errors
  const errorCounts = new Map<number, number>();
  for (const log of logs) {
    if (log.statusCode && log.statusCode >= 400) {
      errorCounts.set(log.statusCode, (errorCounts.get(log.statusCode) || 0) + 1);
    }
  }
  const commonErrors = Array.from(errorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([code]) => code);

  return {
    crawlerType,
    crawlFrequency,
    averageCrawlInterval,
    pagesPerSession,
    maxDepth,
    mostCrawledPaths,
    crawlTimes,
    successRate,
    commonErrors,
  };
}

// =====================================================
// Insights Generation
// =====================================================

/**
 * Generate crawler insights
 */
function generateCrawlerInsights(metrics: {
  totalCrawls: number;
  uniqueCrawlers: number;
  crawlsLast7Days: number;
  averageCrawlsPerDay: number;
  successRate: number;
  errorRate: number;
  crawlerDistribution: Array<{ crawlerType: CrawlerType; crawlCount: number; percentage: number }>;
  topErrors: Array<{ statusCode: number; count: number }>;
}): string[] {
  const insights: string[] = [];

  // Total crawl activity
  if (metrics.totalCrawls < 10) {
    insights.push(
      `Low crawler activity (${metrics.totalCrawls} crawls). Improve content freshness and sitemap to attract more AI crawlers.`
    );
  } else if (metrics.totalCrawls < 100) {
    insights.push(
      `Moderate crawler activity (${metrics.totalCrawls} crawls). Continue publishing high-quality content to increase crawl frequency.`
    );
  } else {
    insights.push(
      `Strong crawler activity (${metrics.totalCrawls} crawls). Your content is actively indexed by AI systems.`
    );
  }

  // Crawler diversity
  if (metrics.uniqueCrawlers < 2) {
    insights.push(
      `Only ${metrics.uniqueCrawlers} crawler type detected. Optimize for multiple AI platforms to increase visibility.`
    );
  } else if (metrics.uniqueCrawlers < 3) {
    insights.push(`${metrics.uniqueCrawlers} crawler types active. Target additional AI platforms for broader reach.`);
  } else {
    insights.push(
      `${metrics.uniqueCrawlers} crawler types active. Excellent multi-platform coverage across AI systems.`
    );
  }

  // Crawl frequency
  if (metrics.averageCrawlsPerDay < 1) {
    insights.push(
      `Low crawl frequency (${metrics.averageCrawlsPerDay} per day). Publish more frequently to trigger regular crawls.`
    );
  } else if (metrics.averageCrawlsPerDay < 5) {
    insights.push(
      `Moderate crawl frequency (${metrics.averageCrawlsPerDay} per day). Maintain content freshness to sustain crawler interest.`
    );
  }

  // Error rate
  if (metrics.errorRate > 20) {
    insights.push(
      `High error rate (${metrics.errorRate}%). Fix ${metrics.topErrors.length} error types to improve crawler experience.`
    );
  } else if (metrics.errorRate > 5) {
    insights.push(
      `Moderate error rate (${metrics.errorRate}%). Review ${metrics.topErrors.length} error types for optimization opportunities.`
    );
  } else if (metrics.errorRate === 0) {
    insights.push(`Perfect crawler health (${metrics.successRate}% success rate). No errors detected.`);
  }

  // Dominant crawler
  if (metrics.crawlerDistribution.length > 0) {
    const dominant = metrics.crawlerDistribution[0];
    if (dominant.percentage > 70) {
      insights.push(
        `${dominant.crawlerType} dominates (${dominant.percentage}% of crawls). Diversify content to attract other AI platforms.`
      );
    }
  }

  return insights.slice(0, 5); // Max 5 insights
}
