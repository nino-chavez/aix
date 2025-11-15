/**
 * Unit Tests: GroundedSearchClient Base Class
 * Phase 1: Provider-Agnostic Grounded Search
 */

import { GroundedSearchClient } from '@/lib/api/grounded-search/grounded-search-client';
import type {
  GroundedSearchCapability,
  GroundedSearchResult,
  GroundedSearchOptions,
} from '@/types/grounded-search';

// Create concrete implementation for testing
class TestGroundedClient extends GroundedSearchClient {
  getCapability(): GroundedSearchCapability {
    return {
      hasNativeGrounding: true,
      hasNativeCitations: true,
      confidence: 'high',
      costMultiplier: 1.0,
    };
  }

  async predictCitations(
    query: string,
    targetDomain: string,
    options?: GroundedSearchOptions
  ): Promise<GroundedSearchResult> {
    return {
      provider: 'gemini',
      willCite: false,
      citationPredictions: [],
      confidence: 95,
      cost: 0.001,
      latencyMs: 100,
      method: 'native_grounding',
    };
  }
}

describe('GroundedSearchClient', () => {
  let client: TestGroundedClient;

  beforeEach(() => {
    client = new TestGroundedClient();
  });

  describe('normalizeDomain', () => {
    it('should remove protocol', () => {
      const normalized = (client as any).normalizeDomain('https://example.com');
      expect(normalized).toBe('example.com');
    });

    it('should remove www prefix', () => {
      const normalized = (client as any).normalizeDomain('www.example.com');
      expect(normalized).toBe('example.com');
    });

    it('should remove trailing slash', () => {
      const normalized = (client as any).normalizeDomain('example.com/');
      expect(normalized).toBe('example.com');
    });

    it('should remove path', () => {
      const normalized = (client as any).normalizeDomain('example.com/path/to/page');
      expect(normalized).toBe('example.com');
    });

    it('should remove query parameters', () => {
      const normalized = (client as any).normalizeDomain('example.com?param=value');
      expect(normalized).toBe('example.com');
    });

    it('should convert to lowercase', () => {
      const normalized = (client as any).normalizeDomain('Example.COM');
      expect(normalized).toBe('example.com');
    });

    it('should handle complex URL', () => {
      const normalized = (client as any).normalizeDomain(
        'HTTPS://WWW.Example.COM/path/to/page?param=value'
      );
      expect(normalized).toBe('example.com');
    });
  });

  describe('extractDomain', () => {
    it('should extract domain from full URL', () => {
      const domain = (client as any).extractDomain('https://example.com/path');
      expect(domain).toBe('example.com');
    });

    it('should handle URLs with subdomains', () => {
      const domain = (client as any).extractDomain('https://blog.example.com/article');
      expect(domain).toBe('blog.example.com');
    });

    it('should handle malformed URLs gracefully', () => {
      const domain = (client as any).extractDomain('example.com');
      expect(domain).toBe('example.com');
    });
  });

  describe('domainsMatch', () => {
    it('should match exact domains', () => {
      const matches = (client as any).domainsMatch('example.com', 'example.com');
      expect(matches).toBe(true);
    });

    it('should match domains ignoring case', () => {
      const matches = (client as any).domainsMatch('Example.COM', 'example.com');
      expect(matches).toBe(true);
    });

    it('should match subdomains', () => {
      const matches = (client as any).domainsMatch('example.com', 'blog.example.com');
      expect(matches).toBe(true);
    });

    it('should match parent domain with subdomain', () => {
      const matches = (client as any).domainsMatch('blog.example.com', 'example.com');
      expect(matches).toBe(true);
    });

    it('should not match different domains', () => {
      const matches = (client as any).domainsMatch('example.com', 'another.com');
      expect(matches).toBe(false);
    });

    it('should not match similar but different domains', () => {
      const matches = (client as any).domainsMatch('example.com', 'examples.com');
      expect(matches).toBe(false);
    });
  });

  describe('validateQuery', () => {
    it('should pass for valid query', () => {
      expect(() => {
        (client as any).validateQuery('What is the best CRM for B2B?');
      }).not.toThrow();
    });

    it('should throw for empty query', () => {
      expect(() => {
        (client as any).validateQuery('');
      }).toThrow('Query cannot be empty');
    });

    it('should throw for whitespace-only query', () => {
      expect(() => {
        (client as any).validateQuery('   ');
      }).toThrow('Query cannot be empty');
    });

    it('should throw for query exceeding max length', () => {
      const longQuery = 'a'.repeat(5001);
      expect(() => {
        (client as any).validateQuery(longQuery);
      }).toThrow('Query too long');
    });
  });

  describe('validateDomain', () => {
    it('should pass for valid domain', () => {
      expect(() => {
        (client as any).validateDomain('example.com');
      }).not.toThrow();
    });

    it('should pass for subdomain', () => {
      expect(() => {
        (client as any).validateDomain('blog.example.com');
      }).not.toThrow();
    });

    it('should throw for empty domain', () => {
      expect(() => {
        (client as any).validateDomain('');
      }).toThrow('Target domain cannot be empty');
    });

    it('should throw for domain without TLD', () => {
      expect(() => {
        (client as any).validateDomain('example');
      }).toThrow('Invalid domain format');
    });
  });
});
