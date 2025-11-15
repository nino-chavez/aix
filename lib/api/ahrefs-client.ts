/**
 * Ahrefs API Client
 *
 * Fetches domain rating metrics from Ahrefs API
 * Docs: https://ahrefs.com/api/documentation
 */

import type { AhrefsMetrics } from '@/types/citation-source';

/**
 * Ahrefs API configuration
 */
const AHREFS_API_BASE_URL = 'https://api.ahrefs.com/v3';
const AHREFS_API_KEY = process.env.AHREFS_API_KEY;

/**
 * Ahrefs API error
 */
export class AhrefsAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'AhrefsAPIError';
  }
}

/**
 * Ahrefs API response for domain metrics
 */
interface _AhrefsDomainMetricsResponse {
  domain: string;
  domain_rating: number;
  ahrefs_rank: number;
  organic_traffic: number;
  organic_keywords: number;
  referring_domains: number;
  dofollow_backlinks: number;
}

/**
 * Get Ahrefs API key
 */
function getAhrefsApiKey(): string {
  if (!AHREFS_API_KEY) {
    throw new AhrefsAPIError(
      'Ahrefs API key not configured. Set AHREFS_API_KEY environment variable.'
    );
  }

  return AHREFS_API_KEY;
}

/**
 * Fetch domain metrics from Ahrefs API
 */
export async function fetchAhrefsMetrics(domain: string): Promise<AhrefsMetrics> {
  try {
    const apiKey = getAhrefsApiKey();

    // Normalize domain (remove protocol, trailing slash)
    const normalizedDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');

    // Ahrefs API endpoint for domain metrics
    const url = `${AHREFS_API_BASE_URL}/site-explorer/domain-rating`;

    const params = new URLSearchParams({
      target: normalizedDomain,
      mode: 'domain',
    });

    const response = await fetch(`${url}?${params}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new AhrefsAPIError(
        `Ahrefs API request failed: ${response.status} ${response.statusText}`,
        response.status,
        errorText
      );
    }

    const data = await response.json();

    if (!data || !data.domain_rating) {
      throw new AhrefsAPIError(`No metrics found for domain: ${domain}`);
    }

    return {
      domain: normalizedDomain,
      domainRating: Math.round(data.domain_rating || 0),
      ahrefsRank: data.ahrefs_rank || 0,
      organicTraffic: data.metrics?.organic?.traffic || 0,
      organicKeywords: data.metrics?.organic?.keywords || 0,
      referringDomains: data.refdomains || 0,
      doFollowBacklinks: data.backlinks?.dofollow || 0,
    };
  } catch (error) {
    if (error instanceof AhrefsAPIError) {
      throw error;
    }

    throw new AhrefsAPIError(
      `Failed to fetch Ahrefs metrics for ${domain}: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Batch fetch Ahrefs metrics for multiple domains
 * Note: Ahrefs API requires individual requests per domain (no native batch support)
 * We'll implement rate limiting to avoid hitting API limits
 */
export async function batchFetchAhrefsMetrics(
  domains: string[],
  delayMs: number = 100
): Promise<AhrefsMetrics[]> {
  if (domains.length === 0) {
    return [];
  }

  const results: AhrefsMetrics[] = [];

  for (const domain of domains) {
    try {
      const metrics = await fetchAhrefsMetrics(domain);
      results.push(metrics);

      // Rate limiting delay between requests
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    } catch (error) {
      console.error(`Error fetching Ahrefs metrics for ${domain}:`, error);
      // Continue with next domain
    }
  }

  return results;
}

/**
 * Check if Ahrefs API is configured
 */
export function isAhrefsConfigured(): boolean {
  return Boolean(AHREFS_API_KEY);
}
