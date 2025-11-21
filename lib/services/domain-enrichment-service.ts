/**
 * Domain Enrichment Service
 * Provides basic domain data from public sources (WHOIS, DNS, etc.)
 * Uses free tier APIs for domain validation and trust signals
 */

export interface DomainEnrichmentData {
  domain: string;
  domainAge?: number; // Days since registration
  registrar?: string;
  tld: string; // Top-level domain (.com, .org, etc.)
  isSubdomain: boolean;
  trustSignals: {
    isGovernment: boolean;
    isEducation: boolean;
    isNonProfit: boolean;
    isKnownAuthority: boolean;
  };
  sslValid: boolean;
  lastChecked: Date;
}

/**
 * Enrich domain with basic public data
 * Uses free APIs and public data sources
 * 
 * @param domain - Domain to enrich
 * @returns Enrichment data
 */
export async function enrichDomain(domain: string): Promise<DomainEnrichmentData> {
  // Normalize domain
  const normalized = normalizeDomain(domain);

  // Extract TLD
  const tld = extractTLD(normalized);
  const isSubdomain = normalized.split('.').length > 2;

  // Check trust signals
  const trustSignals = {
    isGovernment: normalized.endsWith('.gov'),
    isEducation: normalized.endsWith('.edu'),
    isNonProfit: normalized.endsWith('.org'),
    isKnownAuthority: isKnownAuthorityDomain(normalized),
  };

  // TODO: Implement WHOIS lookup using free tier API
  // Options:
  // - whoisxmlapi.com (free tier: 1000 requests/month)
  // - ipwhois.io (free tier available)
  // - Direct WHOIS query (rate limited)

  // TODO: Implement SSL certificate check
  // Can use free SSL Labs API or direct certificate validation

  return {
    domain: normalized,
    tld,
    isSubdomain,
    trustSignals,
    sslValid: true, // Placeholder - would check actual SSL
    lastChecked: new Date(),
  };
}

/**
 * Normalize domain
 */
function normalizeDomain(domain: string): string {
  return domain
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '');
}

/**
 * Extract TLD from domain
 */
function extractTLD(domain: string): string {
  const parts = domain.split('.');
  if (parts.length < 2) return '';
  return parts.slice(-2).join('.'); // Get last two parts (e.g., co.uk, com.au)
}

/**
 * Check if domain is a known authority domain
 */
function isKnownAuthorityDomain(domain: string): boolean {
  const authorityDomains = [
    'wikipedia.org',
    'github.com',
    'stackoverflow.com',
    'reddit.com',
    'medium.com',
    'youtube.com',
    'linkedin.com',
    'twitter.com',
    'x.com',
    'microsoft.com',
    'apple.com',
    'google.com',
    'amazon.com',
  ];

  return authorityDomains.some((auth) => domain.includes(auth));
}

/**
 * Get domain age from WHOIS data
 * Placeholder - requires WHOIS API integration
 */
async function getDomainAge(domain: string): Promise<number | null> {
  // TODO: Implement WHOIS lookup
  // Free tier options:
  // - whoisxmlapi.com: 1000 requests/month free
  // - ipwhois.io: Free tier available
  return null;
}

/**
 * Check SSL certificate validity
 * Placeholder - requires SSL check implementation
 */
async function checkSSLValidity(domain: string): Promise<boolean> {
  // TODO: Implement SSL certificate check
  // Can use:
  // - SSL Labs API (free, rate limited)
  // - Direct certificate validation
  return true; // Placeholder
}

