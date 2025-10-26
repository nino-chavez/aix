/**
 * Type definitions for AI Crawler Analytics (Feature 6)
 *
 * Analyzes AI bot access, robots.txt rules, and crawlability scoring
 */

/**
 * AI bot user agents to detect
 */
export type AIBotType =
  | 'gptbot' // OpenAI GPTBot
  | 'claudebot' // Anthropic ClaudeBot
  | 'googlebot' // Google Googlebot (also used by Gemini)
  | 'bingbot' // Microsoft BingBot (also used by Copilot)
  | 'perplexitybot' // Perplexity PerplexityBot
  | 'anthropic-ai' // Anthropic AI crawler
  | 'cohere-ai' // Cohere AI bot
  | 'diffbot'; // Diffbot crawler

/**
 * Bot access status
 */
export type BotAccessStatus = 'allowed' | 'disallowed' | 'partial' | 'unknown';

/**
 * robots.txt rule
 */
export interface RobotsRule {
  userAgent: string; // User-agent this rule applies to
  type: 'allow' | 'disallow';
  pattern: string; // Path pattern (e.g., /*, /admin/, *.pdf)
}

/**
 * robots.txt parsed data
 */
export interface RobotsTxtData {
  url: string; // URL of robots.txt file
  exists: boolean; // Whether robots.txt exists
  rules: RobotsRule[]; // Parsed rules
  sitemapUrls: string[]; // Sitemap URLs declared in robots.txt
  crawlDelay?: number; // Crawl-delay directive (if present)
  rawContent: string; // Raw robots.txt content
  lastFetched: Date;
}

/**
 * Bot access analysis for a specific bot
 */
export interface BotAccessAnalysis {
  botType: AIBotType;
  botName: string; // Human-readable name (e.g., "OpenAI GPTBot")
  userAgent: string; // Full user agent string
  status: BotAccessStatus;
  allowedPaths: string[]; // Paths explicitly allowed
  disallowedPaths: string[]; // Paths explicitly disallowed
  notes: string[]; // Analysis notes (e.g., "Blocked from all content")
}

/**
 * Sitemap analysis
 */
export interface SitemapAnalysis {
  url: string;
  exists: boolean;
  urlCount: number; // Number of URLs in sitemap
  lastModified?: Date;
  valid: boolean; // Whether sitemap is valid XML
  errors: string[]; // Validation errors
}

/**
 * Site performance metrics for AI bots
 */
export interface SitePerformanceMetrics {
  averageResponseTime: number; // Average response time in ms
  successRate: number; // Percentage of successful requests (2xx status codes)
  errorRate: number; // Percentage of error responses (4xx, 5xx)
  httpsEnabled: boolean; // Whether site uses HTTPS
  redirects: number; // Number of redirects before final response
}

/**
 * Crawlability score breakdown
 */
export interface CrawlabilityScore {
  overall: number; // Overall score (0-100)
  botAccess: number; // Bot access score (0-100, % of bots allowed)
  responseTime: number; // Response time score (0-100, faster = better)
  sitemapAvailability: number; // Sitemap score (0-100)
  robotsTxtQuality: number; // robots.txt quality score (0-100)
  httpsScore: number; // HTTPS score (0 or 100)
  status: 'critical' | 'needs-improvement' | 'good' | 'excellent';
}

/**
 * Crawler analytics input
 */
export interface CrawlerAnalyticsInput {
  organizationId: string;
  domain: string; // Domain to analyze (e.g., example.com)
  checkPaths?: string[]; // Specific paths to check (default: ['/'])
}

/**
 * Crawler analytics result
 */
export interface CrawlerAnalyticsResult {
  organizationId: string;
  domain: string;
  robotsTxt: RobotsTxtData;
  botAccess: BotAccessAnalysis[];
  sitemaps: SitemapAnalysis[];
  performance: SitePerformanceMetrics;
  crawlabilityScore: CrawlabilityScore;
  recommendations: CrawlerRecommendation[];
  analyzedAt: Date;
}

/**
 * Crawler recommendation
 */
export interface CrawlerRecommendation {
  type:
    | 'allow_bot' // Unblock specific AI bot
    | 'fix_robots_txt' // Fix robots.txt syntax errors
    | 'add_sitemap' // Add or fix sitemap
    | 'improve_response_time' // Optimize site performance
    | 'enable_https' // Enable HTTPS
    | 'remove_crawl_delay'; // Remove or reduce crawl-delay
  priority: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  affectedBots?: AIBotType[]; // Bots affected by this issue
  expectedImpact: string; // What will improve if fixed
  implementationSteps: string[]; // How to fix
}

/**
 * Bot user agent mapping
 */
export interface BotUserAgent {
  botType: AIBotType;
  botName: string;
  userAgentPatterns: string[]; // Regex patterns to match user agent
  robotsTxtUserAgent: string; // User-agent string used in robots.txt
  documentation: string; // Link to bot documentation
}

/**
 * robots.txt directive
 */
export interface RobotsTxtDirective {
  directive: string; // Directive name (User-agent, Allow, Disallow, etc.)
  value: string; // Directive value
  lineNumber: number; // Line number in robots.txt
}
