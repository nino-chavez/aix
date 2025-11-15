/**
 * Crawler Analytics Service
 *
 * Analyzes AI bot access, robots.txt rules, and crawlability scoring
 * Feature 6: AI Crawler Analytics
 */

import { fetchAndParseRobotsTxt, isPathAllowed, getRulesForUserAgent } from '@/lib/parsers/robots-txt-parser';
import { getAllAIBots } from '@/lib/utils/ai-bot-user-agents';
import type {
  CrawlerAnalyticsInput,
  CrawlerAnalyticsResult,
  BotAccessAnalysis,
  BotAccessStatus,
  SitemapAnalysis,
  SitePerformanceMetrics,
  CrawlabilityScore,
  CrawlerRecommendation,
} from '@/types/crawler-analytics';

/**
 * Analyze AI bot access and crawlability for a domain
 */
export async function analyzeCrawlerAccess(
  input: CrawlerAnalyticsInput
): Promise<CrawlerAnalyticsResult> {
  const { organizationId, domain, checkPaths = ['/'] } = input;

  // Step 1: Fetch and parse robots.txt
  const robotsTxt = await fetchAndParseRobotsTxt(domain);

  // Step 2: Analyze bot access for each AI bot
  const botAccess = analyzeAIBotAccess(robotsTxt, checkPaths);

  // Step 3: Analyze sitemaps
  const sitemaps = await analyzeSitemaps(domain, robotsTxt.sitemapUrls);

  // Step 4: Measure site performance
  const performance = await measureSitePerformance(domain);

  // Step 5: Calculate crawlability score
  const crawlabilityScore = calculateCrawlabilityScore(
    botAccess,
    sitemaps,
    performance,
    robotsTxt
  );

  // Step 6: Generate recommendations
  const recommendations = generateRecommendations(
    botAccess,
    sitemaps,
    performance,
    robotsTxt
  );

  return {
    organizationId,
    domain,
    robotsTxt,
    botAccess,
    sitemaps,
    performance,
    crawlabilityScore,
    recommendations,
    analyzedAt: new Date(),
  };
}

/**
 * Analyze bot access for all AI bots
 */
function analyzeAIBotAccess(
  robotsTxt: CrawlerAnalyticsResult['robotsTxt'],
  checkPaths: string[]
): BotAccessAnalysis[] {
  const allBots = getAllAIBots();
  const analyses: BotAccessAnalysis[] = [];

  for (const bot of allBots) {
    const userAgent = bot.robotsTxtUserAgent;
    const botRules = getRulesForUserAgent(userAgent, robotsTxt.rules);

    // Check access for each path
    const pathStatuses = checkPaths.map((path) =>
      isPathAllowed(userAgent, path, robotsTxt.rules)
    );

    // Determine overall status
    const allowedCount = pathStatuses.filter((allowed) => allowed).length;
    const disallowedCount = pathStatuses.length - allowedCount;

    let status: BotAccessStatus;
    if (!robotsTxt.exists) {
      status = 'allowed'; // No robots.txt = allowed by default
    } else if (allowedCount === pathStatuses.length) {
      status = 'allowed';
    } else if (disallowedCount === pathStatuses.length) {
      status = 'disallowed';
    } else {
      status = 'partial';
    }

    // Collect allowed/disallowed paths
    const allowedPaths: string[] = [];
    const disallowedPaths: string[] = [];

    for (const rule of botRules) {
      if (rule.type === 'allow') {
        allowedPaths.push(rule.pattern);
      } else {
        disallowedPaths.push(rule.pattern);
      }
    }

    // Generate notes
    const notes: string[] = [];
    if (status === 'disallowed') {
      notes.push(`Blocked from all content (Disallow: /)`);
    } else if (status === 'partial') {
      notes.push(`Partially blocked - some paths disallowed`);
    } else if (status === 'allowed' && !robotsTxt.exists) {
      notes.push(`No robots.txt found - allowed by default`);
    } else {
      notes.push(`Full access granted`);
    }

    analyses.push({
      botType: bot.botType,
      botName: bot.botName,
      userAgent: bot.robotsTxtUserAgent,
      status,
      allowedPaths,
      disallowedPaths,
      notes,
    });
  }

  return analyses;
}

/**
 * Analyze sitemap availability and validity
 */
async function analyzeSitemaps(
  domain: string,
  sitemapUrls: string[]
): Promise<SitemapAnalysis[]> {
  const normalizedDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const analyses: SitemapAnalysis[] = [];

  // If no sitemaps declared in robots.txt, check default location
  const urlsToCheck = sitemapUrls.length > 0
    ? sitemapUrls
    : [`https://${normalizedDomain}/sitemap.xml`];

  for (const url of urlsToCheck) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'AIQ-Crawler-Analyzer/1.0',
        },
        redirect: 'follow',
      });

      if (!response.ok) {
        analyses.push({
          url,
          exists: false,
          urlCount: 0,
          valid: false,
          errors: [`HTTP ${response.status}: ${response.statusText}`],
        });
        continue;
      }

      const content = await response.text();

      // Basic XML validation (check for <urlset> or <sitemapindex>)
      const isValidXML = content.includes('<urlset') || content.includes('<sitemapindex');

      if (!isValidXML) {
        analyses.push({
          url,
          exists: true,
          urlCount: 0,
          valid: false,
          errors: ['Invalid sitemap format - missing <urlset> or <sitemapindex>'],
        });
        continue;
      }

      // Count URLs in sitemap (count <url> or <sitemap> tags)
      const urlMatches = content.match(/<url>/g);
      const sitemapMatches = content.match(/<sitemap>/g);
      const urlCount = (urlMatches?.length || 0) + (sitemapMatches?.length || 0);

      // Extract last modified date if available
      const lastModHeader = response.headers.get('last-modified');
      const lastModified = lastModHeader ? new Date(lastModHeader) : undefined;

      analyses.push({
        url,
        exists: true,
        urlCount,
        lastModified,
        valid: true,
        errors: [],
      });
    } catch (_error) {
      analyses.push({
        url,
        exists: false,
        urlCount: 0,
        valid: false,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      });
    }
  }

  return analyses;
}

/**
 * Measure site performance metrics
 */
async function measureSitePerformance(domain: string): Promise<SitePerformanceMetrics> {
  const normalizedDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');

  // Test both HTTP and HTTPS
  const httpsUrl = `https://${normalizedDomain}/`;
  const httpUrl = `http://${normalizedDomain}/`;

  let httpsEnabled = false;
  let responseTimes: number[] = [];
  let successCount = 0;
  let errorCount = 0;
  let redirectCount = 0;

  // Try HTTPS
  try {
    const startTime = Date.now();
    const response = await fetch(httpsUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'AIQ-Crawler-Analyzer/1.0',
      },
      redirect: 'manual',
    });
    const endTime = Date.now();

    httpsEnabled = true;
    responseTimes.push(endTime - startTime);

    if (response.ok) {
      successCount++;
    } else {
      errorCount++;
    }

    if (response.status >= 300 && response.status < 400) {
      redirectCount++;
    }
  } catch (_error) {
    // HTTPS not available
    errorCount++;
  }

  // Try HTTP (only if HTTPS failed)
  if (!httpsEnabled) {
    try {
      const startTime = Date.now();
      const response = await fetch(httpUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'AIQ-Crawler-Analyzer/1.0',
        },
        redirect: 'manual',
      });
      const endTime = Date.now();

      responseTimes.push(endTime - startTime);

      if (response.ok) {
        successCount++;
      } else {
        errorCount++;
      }

      if (response.status >= 300 && response.status < 400) {
        redirectCount++;
      }
    } catch (_error) {
      errorCount++;
    }
  }

  const totalRequests = successCount + errorCount;
  const averageResponseTime = responseTimes.length > 0
    ? Math.round(responseTimes.reduce((sum, t) => sum + t, 0) / responseTimes.length)
    : 0;

  const successRate = totalRequests > 0 ? Math.round((successCount / totalRequests) * 100) : 0;
  const errorRate = totalRequests > 0 ? Math.round((errorCount / totalRequests) * 100) : 0;

  return {
    averageResponseTime,
    successRate,
    errorRate,
    httpsEnabled,
    redirects: redirectCount,
  };
}

/**
 * Calculate crawlability score
 */
function calculateCrawlabilityScore(
  botAccess: BotAccessAnalysis[],
  sitemaps: SitemapAnalysis[],
  performance: SitePerformanceMetrics,
  robotsTxt: CrawlerAnalyticsResult['robotsTxt']
): CrawlabilityScore {
  // Bot Access Score (0-100): % of bots with full access
  const allowedBots = botAccess.filter((bot) => bot.status === 'allowed').length;
  const botAccessScore = Math.round((allowedBots / botAccess.length) * 100);

  // Response Time Score (0-100): Faster = better
  // Target: <200ms = 100, >2000ms = 0
  let responseTimeScore = 100;
  if (performance.averageResponseTime > 200) {
    responseTimeScore = Math.max(0, 100 - Math.round(((performance.averageResponseTime - 200) / 1800) * 100));
  }

  // Sitemap Availability Score (0-100)
  const validSitemaps = sitemaps.filter((s) => s.exists && s.valid);
  const sitemapScore = validSitemaps.length > 0 ? 100 : 0;

  // robots.txt Quality Score (0-100)
  let robotsTxtScore = 100;
  if (!robotsTxt.exists) {
    robotsTxtScore = 50; // No robots.txt is ok, but not ideal
  } else if (robotsTxt.crawlDelay && robotsTxt.crawlDelay > 10) {
    robotsTxtScore = 70; // High crawl-delay is suboptimal
  }

  // HTTPS Score (0 or 100)
  const httpsScore = performance.httpsEnabled ? 100 : 0;

  // Overall Score (weighted average)
  const overall = Math.round(
    botAccessScore * 0.35 + // 35% weight
    responseTimeScore * 0.25 + // 25% weight
    sitemapScore * 0.20 + // 20% weight
    robotsTxtScore * 0.10 + // 10% weight
    httpsScore * 0.10 // 10% weight
  );

  // Determine status
  let status: CrawlabilityScore['status'];
  if (overall >= 80) {
    status = 'excellent';
  } else if (overall >= 60) {
    status = 'good';
  } else if (overall >= 40) {
    status = 'needs-improvement';
  } else {
    status = 'critical';
  }

  return {
    overall,
    botAccess: botAccessScore,
    responseTime: responseTimeScore,
    sitemapAvailability: sitemapScore,
    robotsTxtQuality: robotsTxtScore,
    httpsScore,
    status,
  };
}

/**
 * Generate recommendations based on analysis
 */
function generateRecommendations(
  botAccess: BotAccessAnalysis[],
  sitemaps: SitemapAnalysis[],
  performance: SitePerformanceMetrics,
  robotsTxt: CrawlerAnalyticsResult['robotsTxt']
): CrawlerRecommendation[] {
  const recommendations: CrawlerRecommendation[] = [];

  // Recommendation: Allow blocked bots
  const blockedBots = botAccess.filter((bot) => bot.status === 'disallowed' || bot.status === 'partial');
  if (blockedBots.length > 0) {
    recommendations.push({
      type: 'allow_bot',
      priority: blockedBots.length > 3 ? 'critical' : 'high',
      description: `${blockedBots.length} AI bots are blocked or partially blocked from accessing your content.`,
      affectedBots: blockedBots.map((bot) => bot.botType),
      expectedImpact: 'Increase visibility in AI-generated answers by allowing bot access',
      implementationSteps: [
        'Edit robots.txt file',
        `Remove or modify Disallow rules for: ${blockedBots.map((b) => b.userAgent).join(', ')}`,
        'Test changes using robots.txt tester tools',
        'Monitor bot access in server logs',
      ],
    });
  }

  // Recommendation: Add or fix sitemap
  const validSitemaps = sitemaps.filter((s) => s.exists && s.valid);
  if (validSitemaps.length === 0) {
    recommendations.push({
      type: 'add_sitemap',
      priority: 'high',
      description: 'No valid sitemap found. Sitemaps help AI bots discover and index your content.',
      expectedImpact: 'Improve content discovery and indexing by AI crawlers',
      implementationSteps: [
        'Generate sitemap.xml file (use sitemap generator tool or CMS plugin)',
        'Upload to root directory (https://yourdomain.com/sitemap.xml)',
        'Add "Sitemap: https://yourdomain.com/sitemap.xml" to robots.txt',
        'Submit sitemap to Google Search Console and Bing Webmaster Tools',
      ],
    });
  }

  // Recommendation: Improve response time
  if (performance.averageResponseTime > 500) {
    recommendations.push({
      type: 'improve_response_time',
      priority: performance.averageResponseTime > 2000 ? 'critical' : 'medium',
      description: `Average response time is ${performance.averageResponseTime}ms (target: <200ms). Slow sites may be deprioritized by AI crawlers.`,
      expectedImpact: 'Faster crawling and more frequent updates in AI knowledge bases',
      implementationSteps: [
        'Enable CDN (Cloudflare, CloudFront, etc.)',
        'Optimize images and compress assets',
        'Enable server-side caching',
        'Minify CSS and JavaScript',
        'Consider upgrading hosting plan',
      ],
    });
  }

  // Recommendation: Enable HTTPS
  if (!performance.httpsEnabled) {
    recommendations.push({
      type: 'enable_https',
      priority: 'critical',
      description: 'Site is not using HTTPS. Many AI bots require secure connections.',
      expectedImpact: 'Enable crawling by security-conscious AI bots',
      implementationSteps: [
        'Obtain SSL certificate (Let\'s Encrypt is free)',
        'Install certificate on web server',
        'Redirect all HTTP traffic to HTTPS',
        'Update internal links to use https://',
        'Test HTTPS configuration',
      ],
    });
  }

  // Recommendation: Remove or reduce crawl-delay
  if (robotsTxt.crawlDelay && robotsTxt.crawlDelay > 10) {
    recommendations.push({
      type: 'remove_crawl_delay',
      priority: 'medium',
      description: `Crawl-delay is set to ${robotsTxt.crawlDelay} seconds. This may slow down content discovery.`,
      expectedImpact: 'Faster content indexing and more timely updates',
      implementationSteps: [
        'Edit robots.txt file',
        `Reduce or remove "Crawl-delay: ${robotsTxt.crawlDelay}" directive`,
        'Consider implementing rate limiting at server level instead',
      ],
    });
  }

  return recommendations;
}
