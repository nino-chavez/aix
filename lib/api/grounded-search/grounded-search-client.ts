/**
 * Abstract Base Class for Grounded Search Clients
 * Phase 1: Provider-Agnostic Grounded Search Abstraction
 *
 * Provides unified interface for citation prediction across all LLM providers.
 */

import type {
  GroundedSearchCapability,
  GroundedSearchResult,
  GroundedSearchOptions,
} from '@/types/grounded-search';

/**
 * Abstract base class for all grounded search implementations
 *
 * Each provider implements this interface with their optimal method:
 * - Gemini: Native Google Search grounding
 * - Perplexity: Native citation API
 * - Claude/GPT-4: Simulated citation prediction
 */
export abstract class GroundedSearchClient {
  /**
   * Predict if query will generate citations for target domain
   *
   * @param query - User query to test
   * @param targetDomain - Domain to check for citations (e.g., "example.com")
   * @param options - Optional configuration
   * @returns Prediction result with citations and confidence
   */
  abstract predictCitations(
    query: string,
    targetDomain: string,
    options?: GroundedSearchOptions
  ): Promise<GroundedSearchResult>;

  /**
   * Get provider's grounded search capability
   *
   * @returns Capability metadata (native support, confidence, cost)
   */
  abstract getCapability(): GroundedSearchCapability;

  /**
   * Normalize domain for comparison
   * Removes protocol, www, trailing slash, and converts to lowercase
   *
   * @param domain - Domain to normalize
   * @returns Normalized domain
   */
  protected normalizeDomain(domain: string): string {
    return domain
      .toLowerCase()
      .replace(/^https?:\/\//, '') // Remove protocol
      .replace(/^www\./, '') // Remove www
      .replace(/\/$/, '') // Remove trailing slash
      .split('/')[0] // Take only domain part (remove path)
      .split('?')[0]; // Remove query parameters
  }

  /**
   * Extract domain from URL
   *
   * @param url - Full URL
   * @returns Extracted domain
   */
  protected extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return this.normalizeDomain(urlObj.hostname);
    } catch {
      // If URL parsing fails, try simple extraction
      return this.normalizeDomain(url);
    }
  }

  /**
   * Check if target domain matches prediction
   *
   * @param targetDomain - Domain to check
   * @param predictedDomain - Predicted domain from citation
   * @returns True if domains match (normalized)
   */
  protected domainsMatch(targetDomain: string, predictedDomain: string): boolean {
    const normalizedTarget = this.normalizeDomain(targetDomain);
    const normalizedPredicted = this.normalizeDomain(predictedDomain);

    // Exact match
    if (normalizedTarget === normalizedPredicted) {
      return true;
    }

    // Subdomain match (e.g., blog.example.com matches example.com)
    if (
      normalizedPredicted.endsWith(`.${normalizedTarget}`) ||
      normalizedTarget.endsWith(`.${normalizedPredicted}`)
    ) {
      return true;
    }

    return false;
  }

  /**
   * Validate query before prediction
   *
   * @param query - Query to validate
   * @throws Error if query is invalid
   */
  protected validateQuery(query: string): void {
    if (!query || query.trim().length === 0) {
      throw new Error('Query cannot be empty');
    }

    if (query.length > 5000) {
      throw new Error('Query too long (max 5000 characters)');
    }
  }

  /**
   * Validate target domain
   *
   * @param domain - Domain to validate
   * @throws Error if domain is invalid
   */
  protected validateDomain(domain: string): void {
    if (!domain || domain.trim().length === 0) {
      throw new Error('Target domain cannot be empty');
    }

    const normalized = this.normalizeDomain(domain);

    // Basic domain validation
    if (!normalized.includes('.')) {
      throw new Error('Invalid domain format (must include TLD)');
    }
  }
}
