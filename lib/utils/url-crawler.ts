/**
 * URL Crawler
 * Smart multi-page content extraction for query generation
 */

export interface CrawlConfig {
  enabled: boolean;
  depth: 0 | 1 | 2;
  maxPages: number;
  sameOriginOnly: boolean;
  includedPaths?: string[];
  excludedPaths?: string[];
}

export interface CrawledPage {
  url: string;
  title: string;
  description: string;
  content: string;
  depth: number;
  links: string[];
}

export interface CrawlResult {
  pages: CrawledPage[];
  totalPages: number;
  totalCharacters: number;
  estimatedTokens: number;
  estimatedCost: number;
}

const DEFAULT_CONFIG: CrawlConfig = {
  enabled: false,
  depth: 0,
  maxPages: 10,
  sameOriginOnly: true,
  excludedPaths: ['/search', '/login', '/signup', '/cart', '/checkout'],
};

/**
 * Extract content from a single page
 */
async function extractPageContent(url: string): Promise<CrawledPage | null> {
  try {
    console.log(`[Crawler] Fetching: ${url}`);

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AIQ/1.0; +https://aiq.signalx.studio)',
      },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      console.warn(`[Crawler] Failed to fetch ${url}: ${response.status}`);
      return null;
    }

    const html = await response.text();

    // Extract title
    const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : '';

    // Extract meta description
    const metaDescMatch = html.match(
      /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i
    );
    const description = metaDescMatch ? metaDescMatch[1].trim() : '';

    // Extract main content
    const mainContentMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
    const contentHtml = mainContentMatch?.[1] || articleMatch?.[1] || html;

    const content = contentHtml
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
      .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '')
      .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 8000); // Limit per page

    // Extract links from main content only
    const mainContent = mainContentMatch?.[1] || articleMatch?.[1] || '';
    const linkMatches = mainContent.matchAll(/<a[^>]*href=["']([^"']+)["']/gi);
    const links = Array.from(linkMatches)
      .map((match) => match[1])
      .filter((link) => link && !link.startsWith('#') && !link.startsWith('javascript:'));

    return {
      url,
      title,
      description,
      content,
      depth: 0,
      links,
    };
  } catch (error) {
    console.error(`[Crawler] Error fetching ${url}:`, error);
    return null;
  }
}

/**
 * Normalize URL (resolve relative paths, remove fragments)
 */
function normalizeUrl(baseUrl: string, link: string): string | null {
  try {
    const base = new URL(baseUrl);
    const resolved = new URL(link, base);

    // Remove fragment
    resolved.hash = '';

    // Remove trailing slash for consistency
    let normalized = resolved.href;
    if (normalized.endsWith('/') && normalized !== resolved.origin + '/') {
      normalized = normalized.slice(0, -1);
    }

    return normalized;
  } catch {
    return null;
  }
}

/**
 * Check if URL should be crawled based on config
 */
function shouldCrawlUrl(
  url: string,
  baseUrl: string,
  config: CrawlConfig,
  visited: Set<string>
): boolean {
  // Already visited
  if (visited.has(url)) return false;

  const urlObj = new URL(url);
  const baseObj = new URL(baseUrl);

  // Same origin check
  if (config.sameOriginOnly && urlObj.origin !== baseObj.origin) {
    return false;
  }

  // Excluded paths
  if (config.excludedPaths?.some((path) => urlObj.pathname.startsWith(path))) {
    return false;
  }

  // Included paths (if specified)
  if (
    config.includedPaths?.length &&
    !config.includedPaths.some((path) => urlObj.pathname.startsWith(path))
  ) {
    return false;
  }

  // Common exclusions
  const excludeExtensions = ['.pdf', '.jpg', '.png', '.gif', '.zip', '.mp4'];
  if (excludeExtensions.some((ext) => urlObj.pathname.toLowerCase().endsWith(ext))) {
    return false;
  }

  return true;
}

/**
 * Crawl a website starting from a URL
 */
export async function crawlWebsite(
  startUrl: string,
  config: Partial<CrawlConfig> = {}
): Promise<CrawlResult> {
  const finalConfig: CrawlConfig = { ...DEFAULT_CONFIG, ...config };

  // If crawling disabled, just fetch single page
  if (!finalConfig.enabled || finalConfig.depth === 0) {
    const page = await extractPageContent(startUrl);
    if (!page) {
      return {
        pages: [],
        totalPages: 0,
        totalCharacters: 0,
        estimatedTokens: 0,
        estimatedCost: 0,
      };
    }

    const totalChars = page.content.length;
    const tokens = Math.ceil(totalChars / 4);
    const cost = (tokens / 1_000_000) * 3.0; // Claude input pricing

    return {
      pages: [page],
      totalPages: 1,
      totalCharacters: totalChars,
      estimatedTokens: tokens,
      estimatedCost: cost,
    };
  }

  // Multi-page crawl
  const pages: CrawledPage[] = [];
  const visited = new Set<string>();
  const queue: Array<{ url: string; depth: number }> = [{ url: startUrl, depth: 0 }];

  console.log(`[Crawler] Starting crawl from ${startUrl} (max depth: ${finalConfig.depth}, max pages: ${finalConfig.maxPages})`);

  while (queue.length > 0 && pages.length < finalConfig.maxPages) {
    const { url, depth } = queue.shift()!;

    // Skip if already visited
    if (visited.has(url)) continue;
    visited.add(url);

    // Fetch page
    const page = await extractPageContent(url);
    if (!page) continue;

    page.depth = depth;
    pages.push(page);

    console.log(`[Crawler] Crawled: ${url} (depth: ${depth}, ${page.content.length} chars)`);

    // Add links to queue if we haven't reached max depth
    if (depth < finalConfig.depth) {
      for (const link of page.links) {
        const normalizedLink = normalizeUrl(url, link);
        if (normalizedLink && shouldCrawlUrl(normalizedLink, startUrl, finalConfig, visited)) {
          queue.push({ url: normalizedLink, depth: depth + 1 });
        }
      }
    }

    // Rate limiting: wait 500ms between requests
    if (queue.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  // Calculate totals
  const totalCharacters = pages.reduce((sum, page) => sum + page.content.length, 0);
  const estimatedTokens = Math.ceil(totalCharacters / 4);
  const estimatedCost = (estimatedTokens / 1_000_000) * 3.0; // Claude input pricing

  console.log(`[Crawler] Complete: ${pages.length} pages, ${totalCharacters} chars, ~${estimatedTokens} tokens, ~$${estimatedCost.toFixed(4)}`);

  return {
    pages,
    totalPages: pages.length,
    totalCharacters,
    estimatedTokens,
    estimatedCost,
  };
}

/**
 * Format crawled pages into a single content string for LLM
 */
export function formatCrawledContent(result: CrawlResult): string {
  if (result.pages.length === 0) return '';

  if (result.pages.length === 1) {
    const page = result.pages[0];
    return [
      page.title ? `PAGE TITLE: ${page.title}` : '',
      page.description ? `PAGE DESCRIPTION: ${page.description}` : '',
      `MAIN CONTENT: ${page.content}`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  // Multi-page format
  const sections = result.pages.map((page, index) => {
    return [
      `=== PAGE ${index + 1} (Depth ${page.depth}): ${page.url} ===`,
      page.title ? `TITLE: ${page.title}` : '',
      page.description ? `DESCRIPTION: ${page.description}` : '',
      `CONTENT: ${page.content}`,
    ]
      .filter(Boolean)
      .join('\n');
  });

  return [
    `=== CRAWLED CONTENT FROM ${result.totalPages} PAGES ===`,
    `Total: ${result.totalCharacters} characters from ${result.totalPages} pages`,
    '',
    ...sections,
  ].join('\n\n');
}

/**
 * Estimate cost for a crawl configuration
 */
export function estimateCrawlCost(config: CrawlConfig, queryCount: number = 20): {
  pages: number;
  characters: number;
  tokens: number;
  costPerGeneration: number;
  totalCost: number;
} {
  // Rough estimates based on depth
  let estimatedPages = 1;
  let charsPerPage = 8000;

  switch (config.depth) {
    case 0:
      estimatedPages = 1;
      break;
    case 1:
      estimatedPages = Math.min(5, config.maxPages);
      break;
    case 2:
      estimatedPages = Math.min(10, config.maxPages);
      break;
  }

  const totalChars = estimatedPages * charsPerPage;
  const tokens = Math.ceil(totalChars / 4);
  const costPerGeneration = (tokens / 1_000_000) * 3.0;

  // Add output cost estimate (generation)
  const outputTokensPerQuery = 150; // Average query + metadata
  const outputCost = (outputTokensPerQuery * queryCount / 1_000_000) * 15.0;

  const totalCost = costPerGeneration + outputCost;

  return {
    pages: estimatedPages,
    characters: totalChars,
    tokens,
    costPerGeneration,
    totalCost,
  };
}
