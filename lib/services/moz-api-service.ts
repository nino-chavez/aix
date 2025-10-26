/**
 * Moz API Integration Service
 * Phase 8: Source Intelligence - Week 1
 *
 * Integrate with Moz Links API to fetch domain authority metrics
 */

import type { AuthorityMetrics } from '@/types/source-authority';
import { createSourceAuthorityError } from '@/types/source-authority';

// =====================================================
// Moz API Configuration
// =====================================================

const MOZ_API_BASE_URL = 'https://lsapi.seomoz.com/v2';
const MOZ_API_TIMEOUT = 30000; // 30 seconds

/**
 * Get Moz API credentials from environment
 */
function getMozCredentials(): { accessId: string; secretKey: string } {
  const accessId = process.env.MOZ_ACCESS_ID;
  const secretKey = process.env.MOZ_SECRET_KEY;

  if (!accessId || !secretKey) {
    throw new Error('MOZ_ACCESS_ID and MOZ_SECRET_KEY environment variables are required');
  }

  return { accessId, secretKey };
}

/**
 * Create Basic Auth header for Moz API
 */
function createAuthHeader(): string {
  const { accessId, secretKey } = getMozCredentials();
  const credentials = Buffer.from(`${accessId}:${secretKey}`).toString('base64');
  return `Basic ${credentials}`;
}

// =====================================================
// API Request Functions
// =====================================================

/**
 * Fetch domain metrics from Moz API
 *
 * @param domain - Domain to fetch metrics for (e.g., "example.com")
 * @returns Domain authority and spam score
 */
export async function fetchDomainAuthority(domain: string): Promise<AuthorityMetrics> {
  console.log('[Moz API] Fetching domain authority for:', domain);

  try {
    const authHeader = createAuthHeader();

    // Moz API endpoint
    const url = `${MOZ_API_BASE_URL}/url_metrics`;

    // Request body
    const body = JSON.stringify({
      targets: [domain],
    });

    // Make request
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body,
      signal: AbortSignal.timeout(MOZ_API_TIMEOUT),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Moz API] Error response:', response.status, errorText);

      if (response.status === 429) {
        throw createSourceAuthorityError('RATE_LIMIT_EXCEEDED', 'Moz API rate limit exceeded');
      }

      throw createSourceAuthorityError(
        'MOZ_API_ERROR',
        `Moz API request failed: ${response.status} ${errorText}`
      );
    }

    const data = await response.json();

    // Moz returns array of results
    if (!data.results || data.results.length === 0) {
      throw createSourceAuthorityError('MOZ_API_ERROR', 'No results returned from Moz API');
    }

    const result = data.results[0];

    // Extract metrics
    const domainAuthority = result.domain_authority ?? undefined;
    const spamScore = result.spam_score ?? undefined;
    const referringDomains = result.external_pages_to_root_domain ?? undefined;

    console.log('[Moz API] Domain authority fetched:', {
      domain,
      domainAuthority,
      spamScore,
      referringDomains,
    });

    return {
      domain,
      domainAuthority,
      spamScore,
      referringDomains,
      provider: 'moz',
      lastUpdated: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'SourceAuthorityError') {
      throw error;
    }

    console.error('[Moz API] Error fetching domain authority:', error);

    throw createSourceAuthorityError(
      'MOZ_API_ERROR',
      `Failed to fetch domain authority: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Batch fetch domain authority for multiple domains
 *
 * @param domains - Array of domains to fetch
 * @returns Map of domain to metrics
 */
export async function batchFetchDomainAuthority(
  domains: string[]
): Promise<Record<string, AuthorityMetrics>> {
  console.log('[Moz API] Batch fetching domain authority for', domains.length, 'domains');

  const results: Record<string, AuthorityMetrics> = {};

  // Moz API allows 100 rows per request (free tier)
  // We'll batch in groups of 50 to be conservative
  const batchSize = 50;

  for (let i = 0; i < domains.length; i += batchSize) {
    const batch = domains.slice(i, i + batchSize);

    console.log('[Moz API] Processing batch', Math.floor(i / batchSize) + 1, 'of', Math.ceil(domains.length / batchSize));

    try {
      const authHeader = createAuthHeader();

      const url = `${MOZ_API_BASE_URL}/url_metrics`;

      const body = JSON.stringify({
        targets: batch,
      });

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body,
        signal: AbortSignal.timeout(MOZ_API_TIMEOUT),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[Moz API] Batch request error:', response.status, errorText);

        if (response.status === 429) {
          throw createSourceAuthorityError('RATE_LIMIT_EXCEEDED', 'Moz API rate limit exceeded');
        }

        // Continue with next batch on error
        console.warn('[Moz API] Skipping batch due to error');
        continue;
      }

      const data = await response.json();

      // Process results
      if (data.results) {
        for (const result of data.results) {
          const domain = result.page || result.subdomain || result.root_domain;

          if (domain) {
            results[domain] = {
              domain,
              domainAuthority: result.domain_authority ?? undefined,
              spamScore: result.spam_score ?? undefined,
              referringDomains: result.external_pages_to_root_domain ?? undefined,
              provider: 'moz',
              lastUpdated: new Date().toISOString(),
            };
          }
        }
      }

      // Rate limit: wait 1 second between batches
      if (i + batchSize < domains.length) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error('[Moz API] Error in batch', Math.floor(i / batchSize) + 1, ':', error);
      // Continue with next batch
    }
  }

  console.log('[Moz API] Batch fetch complete:', Object.keys(results).length, 'domains fetched');

  return results;
}

/**
 * Check if domain authority data is stale (older than 30 days)
 *
 * @param lastUpdated - ISO timestamp of last update
 * @returns True if data is stale (> 30 days old)
 */
export function isAuthorityDataStale(lastUpdated: string): boolean {
  const lastUpdatedDate = new Date(lastUpdated);
  const now = new Date();
  const daysSinceUpdate = (now.getTime() - lastUpdatedDate.getTime()) / (1000 * 60 * 60 * 24);

  return daysSinceUpdate > 30;
}

/**
 * Validate domain before fetching
 *
 * @param domain - Domain to validate
 * @returns True if valid domain format
 */
export function isValidMozDomain(domain: string): boolean {
  // Remove protocol if present
  const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');

  // Basic domain validation
  const domainRegex = /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}$/i;

  return domainRegex.test(cleanDomain);
}

/**
 * Clean domain for Moz API (remove protocol, trailing slash)
 *
 * @param domain - Domain to clean
 * @returns Cleaned domain
 */
export function cleanDomainForMoz(domain: string): string {
  return domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
}
