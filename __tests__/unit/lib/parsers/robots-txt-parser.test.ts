/**
 * Unit tests for robots.txt Parser
 * Feature 6: AI Crawler Analytics
 */

import { describe, it, expect } from '@jest/globals';
import {
  parseRobotsTxtContent,
  matchesPattern,
  isPathAllowed,
  getRulesForUserAgent,
  validateRobotsTxt,
} from '@/lib/parsers/robots-txt-parser';

describe('robots.txt Parser', () => {
  describe('parseRobotsTxtContent', () => {
    it('should parse basic robots.txt with allow and disallow rules', () => {
      const content = `
User-agent: *
Disallow: /admin/
Allow: /admin/public/

User-agent: Googlebot
Allow: /
      `;

      const parsed = parseRobotsTxtContent(content, 'https://example.com/robots.txt');

      expect(parsed.exists).toBe(true);
      expect(parsed.rules.length).toBe(3);
      expect(parsed.rules).toContainEqual({
        userAgent: '*',
        type: 'disallow',
        pattern: '/admin/',
      });
      expect(parsed.rules).toContainEqual({
        userAgent: '*',
        type: 'allow',
        pattern: '/admin/public/',
      });
      expect(parsed.rules).toContainEqual({
        userAgent: 'Googlebot',
        type: 'allow',
        pattern: '/',
      });
    });

    it('should extract sitemap URLs', () => {
      const content = `
User-agent: *
Disallow: /admin/

Sitemap: https://example.com/sitemap.xml
Sitemap: https://example.com/sitemap-news.xml
      `;

      const parsed = parseRobotsTxtContent(content, 'https://example.com/robots.txt');

      expect(parsed.sitemapUrls).toEqual([
        'https://example.com/sitemap.xml',
        'https://example.com/sitemap-news.xml',
      ]);
    });

    it('should extract crawl-delay directive', () => {
      const content = `
User-agent: *
Crawl-delay: 10
Disallow: /admin/
      `;

      const parsed = parseRobotsTxtContent(content, 'https://example.com/robots.txt');

      expect(parsed.crawlDelay).toBe(10);
    });

    it('should ignore comments and empty lines', () => {
      const content = `
# This is a comment
User-agent: *
Disallow: /admin/

# Another comment
Allow: /public/
      `;

      const parsed = parseRobotsTxtContent(content, 'https://example.com/robots.txt');

      expect(parsed.rules.length).toBe(2);
    });

    it('should handle case-insensitive directives', () => {
      const content = `
USER-AGENT: *
DISALLOW: /admin/
ALLOW: /public/
      `;

      const parsed = parseRobotsTxtContent(content, 'https://example.com/robots.txt');

      expect(parsed.rules.length).toBe(2);
      expect(parsed.rules[0].userAgent).toBe('*');
      expect(parsed.rules[0].type).toBe('disallow');
    });
  });

  describe('matchesPattern', () => {
    it('should match exact paths', () => {
      expect(matchesPattern('/admin', '/admin')).toBe(true);
      expect(matchesPattern('/admin/', '/admin/')).toBe(true);
      expect(matchesPattern('/admin', '/admin/')).toBe(false);
    });

    it('should match wildcard patterns', () => {
      expect(matchesPattern('/admin/users', '/admin/*')).toBe(true);
      expect(matchesPattern('/admin/settings/users', '/admin/*')).toBe(true);
      expect(matchesPattern('/public/admin', '/admin/*')).toBe(false);
    });

    it('should match end anchors', () => {
      expect(matchesPattern('/page.pdf', '*.pdf$')).toBe(true);
      expect(matchesPattern('/docs/page.pdf', '*.pdf$')).toBe(true);
      expect(matchesPattern('/page.pdf.backup', '*.pdf$')).toBe(false);
    });

    it('should match empty or root patterns', () => {
      expect(matchesPattern('/anything', '')).toBe(true);
      expect(matchesPattern('/anything', '/')).toBe(true);
      expect(matchesPattern('/anything/path', '/')).toBe(true);
    });

    it('should match prefix patterns', () => {
      expect(matchesPattern('/admin/users', '/admin')).toBe(true);
      expect(matchesPattern('/admin', '/admin')).toBe(true);
      expect(matchesPattern('/admi', '/admin')).toBe(false);
    });
  });

  describe('isPathAllowed', () => {
    it('should allow all paths when no rules exist', () => {
      expect(isPathAllowed('Googlebot', '/admin', [])).toBe(true);
      expect(isPathAllowed('*', '/anything', [])).toBe(true);
    });

    it('should disallow paths matching disallow rules', () => {
      const rules = [
        { userAgent: '*', type: 'disallow' as const, pattern: '/admin/' },
      ];

      expect(isPathAllowed('Googlebot', '/admin/users', rules)).toBe(false);
      expect(isPathAllowed('Googlebot', '/public/page', rules)).toBe(true);
    });

    it('should prioritize allow over disallow for same length', () => {
      const rules = [
        { userAgent: '*', type: 'disallow' as const, pattern: '/admin/' },
        { userAgent: '*', type: 'allow' as const, pattern: '/admin/public/' },
      ];

      expect(isPathAllowed('Googlebot', '/admin/users', rules)).toBe(false);
      expect(isPathAllowed('Googlebot', '/admin/public/page', rules)).toBe(true);
    });

    it('should use most specific rule (longest match)', () => {
      const rules = [
        { userAgent: '*', type: 'disallow' as const, pattern: '/admin/' },
        { userAgent: '*', type: 'allow' as const, pattern: '/admin/public/' },
      ];

      expect(isPathAllowed('Googlebot', '/admin/users', rules)).toBe(false);
      expect(isPathAllowed('Googlebot', '/admin/public/page', rules)).toBe(true);
    });

    it('should match user agent case-insensitively', () => {
      const rules = [
        { userAgent: 'GoogleBot', type: 'disallow' as const, pattern: '/admin/' },
      ];

      expect(isPathAllowed('googlebot', '/admin/users', rules)).toBe(false);
      expect(isPathAllowed('GOOGLEBOT', '/admin/users', rules)).toBe(false);
    });

    it('should apply wildcard (*) rules to all user agents', () => {
      const rules = [
        { userAgent: '*', type: 'disallow' as const, pattern: '/admin/' },
      ];

      expect(isPathAllowed('Googlebot', '/admin/users', rules)).toBe(false);
      expect(isPathAllowed('Bingbot', '/admin/users', rules)).toBe(false);
      expect(isPathAllowed('GPTBot', '/admin/users', rules)).toBe(false);
    });
  });

  describe('getRulesForUserAgent', () => {
    it('should get rules for specific user agent', () => {
      const rules = [
        { userAgent: 'Googlebot', type: 'disallow' as const, pattern: '/admin/' },
        { userAgent: 'Bingbot', type: 'disallow' as const, pattern: '/private/' },
        { userAgent: '*', type: 'allow' as const, pattern: '/' },
      ];

      const googlebotRules = getRulesForUserAgent('Googlebot', rules);
      expect(googlebotRules.length).toBe(2); // Googlebot + wildcard
      expect(googlebotRules).toContainEqual(rules[0]);
      expect(googlebotRules).toContainEqual(rules[2]);
    });

    it('should include wildcard rules', () => {
      const rules = [
        { userAgent: '*', type: 'disallow' as const, pattern: '/admin/' },
        { userAgent: 'Googlebot', type: 'allow' as const, pattern: '/' },
      ];

      const googlebotRules = getRulesForUserAgent('Googlebot', rules);
      expect(googlebotRules.length).toBe(2);
    });

    it('should match user agent case-insensitively', () => {
      const rules = [
        { userAgent: 'GoogleBot', type: 'disallow' as const, pattern: '/admin/' },
      ];

      const googlebotRules = getRulesForUserAgent('googlebot', rules);
      expect(googlebotRules.length).toBe(1);
    });
  });

  describe('validateRobotsTxt', () => {
    it('should validate correct robots.txt', () => {
      const content = `
User-agent: *
Disallow: /admin/
Allow: /public/
      `;

      const validation = validateRobotsTxt(content);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toEqual([]);
    });

    it('should detect allow/disallow before user-agent', () => {
      const content = `
Disallow: /admin/
User-agent: *
      `;

      const validation = validateRobotsTxt(content);
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
      expect(validation.errors[0]).toContain('before any User-agent');
    });

    it('should detect invalid directive format', () => {
      const content = `
User-agent: *
Disallow /admin/
      `;

      const validation = validateRobotsTxt(content);
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
      expect(validation.errors[0]).toContain('missing colon');
    });

    it('should allow comments and empty lines', () => {
      const content = `
# Comment
User-agent: *

Disallow: /admin/
      `;

      const validation = validateRobotsTxt(content);
      expect(validation.valid).toBe(true);
    });
  });
});
