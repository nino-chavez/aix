/**
 * robots.txt Parser
 *
 * Parses robots.txt files and extracts rules, sitemaps, and directives
 */

import type { RobotsTxtData, RobotsRule, RobotsTxtDirective } from '@/types/crawler-analytics';

/**
 * Fetch and parse robots.txt for a domain
 */
export async function fetchAndParseRobotsTxt(domain: string): Promise<RobotsTxtData> {
  // Normalize domain (remove protocol, trailing slash)
  const normalizedDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');

  // Construct robots.txt URL (always use HTTPS first, fallback to HTTP)
  const httpsUrl = `https://${normalizedDomain}/robots.txt`;
  const httpUrl = `http://${normalizedDomain}/robots.txt`;

  let robotsTxtContent = '';
  let robotsTxtUrl = httpsUrl;
  let exists = false;

  try {
    // Try HTTPS first
    const httpsResponse = await fetch(httpsUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'AIQ-Crawler-Analyzer/1.0',
      },
      redirect: 'follow',
    });

    if (httpsResponse.ok) {
      robotsTxtContent = await httpsResponse.text();
      exists = true;
    } else {
      // Fallback to HTTP
      const httpResponse = await fetch(httpUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'AIQ-Crawler-Analyzer/1.0',
        },
        redirect: 'follow',
      });

      if (httpResponse.ok) {
        robotsTxtContent = await httpResponse.text();
        robotsTxtUrl = httpUrl;
        exists = true;
      }
    }
  } catch (error) {
    console.error(`Error fetching robots.txt for ${domain}:`, error);
    // robots.txt doesn't exist or is inaccessible
  }

  if (!exists) {
    // Return empty robots.txt data
    return {
      url: httpsUrl,
      exists: false,
      rules: [],
      sitemapUrls: [],
      rawContent: '',
      lastFetched: new Date(),
    };
  }

  // Parse robots.txt content
  const parsedData = parseRobotsTxtContent(robotsTxtContent, robotsTxtUrl);

  return {
    ...parsedData,
    lastFetched: new Date(),
  };
}

/**
 * Parse robots.txt content
 */
export function parseRobotsTxtContent(content: string, url: string): Omit<RobotsTxtData, 'lastFetched'> {
  const lines = content.split('\n');
  const rules: RobotsRule[] = [];
  const sitemapUrls: string[] = [];
  let crawlDelay: number | undefined;
  let currentUserAgent: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip empty lines and comments
    if (!line || line.startsWith('#')) {
      continue;
    }

    // Parse directive
    const directive = parseDirective(line, i + 1);

    if (!directive) {
      continue; // Invalid directive, skip
    }

    const directiveName = directive.directive.toLowerCase();
    const value = directive.value;

    // Handle different directives
    switch (directiveName) {
      case 'user-agent':
        currentUserAgent = value;
        break;

      case 'allow':
        if (currentUserAgent) {
          rules.push({
            userAgent: currentUserAgent,
            type: 'allow',
            pattern: value,
          });
        }
        break;

      case 'disallow':
        if (currentUserAgent) {
          rules.push({
            userAgent: currentUserAgent,
            type: 'disallow',
            pattern: value,
          });
        }
        break;

      case 'sitemap':
        sitemapUrls.push(value);
        break;

      case 'crawl-delay':
        const delay = parseFloat(value);
        if (!isNaN(delay)) {
          crawlDelay = delay;
        }
        break;

      default:
        // Unknown directive, ignore
        break;
    }
  }

  return {
    url,
    exists: true,
    rules,
    sitemapUrls,
    crawlDelay,
    rawContent: content,
  };
}

/**
 * Parse a single directive line
 */
function parseDirective(line: string, lineNumber: number): RobotsTxtDirective | null {
  const colonIndex = line.indexOf(':');

  if (colonIndex === -1) {
    // Invalid directive (no colon)
    return null;
  }

  const directive = line.substring(0, colonIndex).trim();
  const value = line.substring(colonIndex + 1).trim();

  return {
    directive,
    value,
    lineNumber,
  };
}

/**
 * Check if a path matches a robots.txt pattern
 * Supports wildcards (*) and end anchors ($)
 */
export function matchesPattern(path: string, pattern: string): boolean {
  if (pattern === '' || pattern === '/') {
    // Empty or root pattern matches everything
    return true;
  }

  // Escape special regex characters except * and $
  let regexPattern = pattern
    .replace(/[.+?^{}()|[\]\\]/g, '\\$&') // Escape special chars
    .replace(/\*/g, '.*'); // Convert * to .*

  // Handle end anchor ($)
  if (regexPattern.endsWith('$')) {
    regexPattern = regexPattern.slice(0, -1) + '$';
  } else {
    // If no end anchor, match as prefix
    regexPattern = '^' + regexPattern;
  }

  const regex = new RegExp(regexPattern);
  return regex.test(path);
}

/**
 * Check if a user agent is allowed to access a path
 */
export function isPathAllowed(
  userAgent: string,
  path: string,
  rules: RobotsRule[]
): boolean {
  // Get rules for this user agent (case-insensitive)
  const normalizedUserAgent = userAgent.toLowerCase();

  const applicableRules = rules.filter(
    (rule) =>
      rule.userAgent.toLowerCase() === normalizedUserAgent ||
      rule.userAgent === '*'
  );

  if (applicableRules.length === 0) {
    // No rules for this user agent, allowed by default
    return true;
  }

  // Most specific rule wins (longer pattern = more specific)
  // Also, Allow takes precedence over Disallow for same length
  let allowed = true; // Default: allowed
  let longestMatchLength = 0;

  for (const rule of applicableRules) {
    if (matchesPattern(path, rule.pattern)) {
      const matchLength = rule.pattern.length;

      if (matchLength > longestMatchLength) {
        // More specific rule
        longestMatchLength = matchLength;
        allowed = rule.type === 'allow';
      } else if (matchLength === longestMatchLength && rule.type === 'allow') {
        // Same specificity, but Allow takes precedence
        allowed = true;
      }
    }
  }

  return allowed;
}

/**
 * Get all rules for a specific user agent
 */
export function getRulesForUserAgent(
  userAgent: string,
  rules: RobotsRule[]
): RobotsRule[] {
  const normalizedUserAgent = userAgent.toLowerCase();

  return rules.filter(
    (rule) =>
      rule.userAgent.toLowerCase() === normalizedUserAgent ||
      rule.userAgent === '*'
  );
}

/**
 * Validate robots.txt syntax
 */
export function validateRobotsTxt(content: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const lines = content.split('\n');
  let hasUserAgent = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line || line.startsWith('#')) {
      continue;
    }

    const directive = parseDirective(line, i + 1);

    if (!directive) {
      errors.push(`Line ${i + 1}: Invalid directive format (missing colon)`);
      continue;
    }

    const directiveName = directive.directive.toLowerCase();

    if (directiveName === 'user-agent') {
      hasUserAgent = true;
    } else if (directiveName === 'allow' || directiveName === 'disallow') {
      if (!hasUserAgent) {
        errors.push(`Line ${i + 1}: Allow/Disallow directive before any User-agent`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
