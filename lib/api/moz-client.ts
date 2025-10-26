/**
 * Moz API Client
 *
 * Fetches domain authority metrics from Moz API
 * Docs: https://moz.com/api/links
 */

import type { MozMetrics } from '@/types/citation-source';

/**
 * Moz API configuration
 */
const MOZ_API_BASE_URL = 'https://lsapi.seomoz.com/v2';
const MOZ_ACCESS_ID = process.env.MOZ_ACCESS_ID;
const MOZ_SECRET_KEY = process.env.MOZ_SECRET_KEY;

/**
 * Moz API error
 */
export class MozAPIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'MozAPIError';
  }
}

/**
 * Moz API response for URL metrics
 */
interface MozURLMetricsResponse {
  domain_authority: number;
  spam_score: number;
  page_authority: number;
  external_pages_to_subdomain: number;
  external_root_domains_to_subdomain: number;
  root_domains_to_root_domain: number;
  external_indirect_pages_to_root_domain: number;
}

/**
 * Get Moz API credentials
 */
function getMozCredentials(): { accessId: string; secretKey: string } {
  if (!MOZ_ACCESS_ID || !MOZ_SECRET_KEY) {
    throw new MozAPIError(
      'Moz API credentials not configured. Set MOZ_ACCESS_ID and MOZ_SECRET_KEY environment variables.'
    );
  }

  return {
    accessId: MOZ_ACCESS_ID,
    secretKey: MOZ_SECRET_KEY,
  };
}

/**
 * Create Basic Auth header for Moz API
 */
function createAuthHeader(): string {
  const { accessId, secretKey } = getMozCredentials();
  const credentials = Buffer.from(`${accessId}:${secretKey}`).toString('base64');
  return `Basic ${credentials}`;
}

/**
 * Fetch domain metrics from Moz API
 */
export async function fetchMozMetrics(domain: string): Promise<MozMetrics> {
  try {
    const authHeader = createAuthHeader();

    // Normalize domain (remove protocol, trailing slash)
    const normalizedDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');

    // Moz API endpoint for URL metrics
    const url = `${MOZ_API_BASE_URL}/url_metrics`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        targets: [normalizedDomain],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new MozAPIError(
        `Moz API request failed: ${response.status} ${response.statusText}`,
        response.status,
        errorText
      );
    }

    const data = await response.json();

    // Moz returns array of results
    if (!data.results || data.results.length === 0) {
      throw new MozAPIError(`No metrics found for domain: ${domain}`);
    }

    const metrics: MozURLMetricsResponse = data.results[0];

    return {
      domain: normalizedDomain,
      domainAuthority: Math.round(metrics.domain_authority || 0),
      spamScore: Math.round(metrics.spam_score || 0),
      mozRank: metrics.page_authority || 0,
      externalBacklinks: metrics.external_pages_to_subdomain || 0,
      linkingRootDomains: metrics.root_domains_to_root_domain || 0,
    };
  } catch (error) {
    if (error instanceof MozAPIError) {
      throw error;
    }

    throw new MozAPIError(
      `Failed to fetch Moz metrics for ${domain}: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Batch fetch Moz metrics for multiple domains
 * Note: Moz API supports batch requests (up to 50 domains per request)
 */
export async function batchFetchMozMetrics(domains: string[]): Promise<MozMetrics[]> {
  if (domains.length === 0) {
    return [];
  }

  // Moz supports up to 50 domains per batch request
  const BATCH_SIZE = 50;
  const batches: string[][] = [];

  for (let i = 0; i < domains.length; i += BATCH_SIZE) {
    batches.push(domains.slice(i, i + BATCH_SIZE));
  }

  const results: MozMetrics[] = [];

  for (const batch of batches) {
    try {
      const authHeader = createAuthHeader();

      // Normalize domains
      const normalizedDomains = batch.map((d) =>
        d.replace(/^https?:\/\//, '').replace(/\/$/, '')
      );

      const url = `${MOZ_API_BASE_URL}/url_metrics`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          targets: normalizedDomains,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Moz batch request failed for batch:`, batch, errorText);
        continue; // Skip this batch but continue with others
      }

      const data = await response.json();

      if (data.results && Array.isArray(data.results)) {
        for (let i = 0; i < data.results.length; i++) {
          const metrics: MozURLMetricsResponse = data.results[i];
          results.push({
            domain: normalizedDomains[i],
            domainAuthority: Math.round(metrics.domain_authority || 0),
            spamScore: Math.round(metrics.spam_score || 0),
            mozRank: metrics.page_authority || 0,
            externalBacklinks: metrics.external_pages_to_subdomain || 0,
            linkingRootDomains: metrics.root_domains_to_root_domain || 0,
          });
        }
      }
    } catch (error) {
      console.error(`Error fetching Moz metrics for batch:`, batch, error);
      // Continue with next batch
    }
  }

  return results;
}

/**
 * Check if Moz API is configured
 */
export function isMozConfigured(): boolean {
  return Boolean(MOZ_ACCESS_ID && MOZ_SECRET_KEY);
}
