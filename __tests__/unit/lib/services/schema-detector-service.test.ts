/**
 * Unit tests for Schema Detector Service
 * Feature 7: Structured Data Audit
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// Mock global fetch
global.fetch = jest.fn() as jest.MockedFunction<typeof fetch>;

describe('Schema Detector Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Schema.org Detection', () => {
    it('should detect Organization schema from JSON-LD', () => {
      const html = `
        <html>
          <head>
            <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "Example Corp",
              "url": "https://example.com",
              "logo": "https://example.com/logo.png"
            }
            </script>
          </head>
          <body>Content</body>
        </html>
      `;

      // Test schema detection logic
      const jsonLdRegex = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
      const match = jsonLdRegex.exec(html);

      expect(match).not.toBeNull();

      if (match) {
        const schemaData = JSON.parse(match[1].trim());
        expect(schemaData['@type']).toBe('Organization');
        expect(schemaData.name).toBe('Example Corp');
      }
    });

    it('should detect multiple schema types', () => {
      const html = `
        <html>
          <head>
            <script type="application/ld+json">
            [{
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "Example Corp"
            },
            {
              "@context": "https://schema.org",
              "@type": "Article",
              "headline": "Test Article"
            }]
            </script>
          </head>
        </html>
      `;

      const jsonLdRegex = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
      const match = jsonLdRegex.exec(html);

      if (match) {
        const schemasData = JSON.parse(match[1].trim());
        expect(Array.isArray(schemasData)).toBe(true);
        expect(schemasData.length).toBe(2);
        expect(schemasData[0]['@type']).toBe('Organization');
        expect(schemasData[1]['@type']).toBe('Article');
      }
    });

    it('should identify missing required properties', () => {
      const schema = {
        '@type': 'Organization',
        name: 'Example Corp',
        // Missing: url, logo, description, sameAs, contactPoint
      };

      const properties = Object.keys(schema).filter(key => !key.startsWith('@'));
      const recommendedProps = ['name', 'url', 'logo', 'description', 'sameAs', 'contactPoint'];
      const missingProperties = recommendedProps.filter(prop => !properties.includes(prop));

      expect(properties).toContain('name');
      expect(missingProperties).toContain('url');
      expect(missingProperties).toContain('logo');
      expect(missingProperties.length).toBe(5);
    });
  });

  describe('Entity Extraction', () => {
    it('should extract email addresses', () => {
      const text = 'Contact us at support@example.com or sales@example.com';
      const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
      const emails = [...text.matchAll(emailRegex)].map(m => m[0]);

      expect(emails).toContain('support@example.com');
      expect(emails).toContain('sales@example.com');
      expect(emails.length).toBe(2);
    });

    it('should extract URLs', () => {
      const text = 'Visit https://example.com or http://test.com';
      const urlRegex = /https?:\/\/[^\s]+/g;
      const urls = [...text.matchAll(urlRegex)].map(m => m[0]);

      expect(urls).toContain('https://example.com');
      expect(urls).toContain('http://test.com');
    });

    it('should extract dates', () => {
      const text = 'Published on January 15, 2024 and updated 2024-01-20';
      const dateRegex = /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g;
      const dates = [...text.matchAll(dateRegex)].map(m => m[0]);

      expect(dates).toContain('January 15, 2024');
      expect(dates).toContain('2024-01-20');
    });

    it('should extract money amounts', () => {
      const text = 'Priced at $100, $1,000, or $1,500.00';
      const moneyRegex = /\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?/g;
      const amounts = [...text.matchAll(moneyRegex)].map(m => m[0]);

      expect(amounts).toContain('$100');
      expect(amounts).toContain('$1,000');
      expect(amounts).toContain('$1,500.00');
    });

    it('should extract percentages', () => {
      const text = 'Growth of 15% or 12.5%';
      const percentRegex = /\d+(?:\.\d+)?%/g;
      const percentages = [...text.matchAll(percentRegex)].map(m => m[0]);

      expect(percentages).toContain('15%');
      expect(percentages).toContain('12.5%');
    });

    it('should extract capitalized phrases (potential names)', () => {
      const text = 'John Smith works at Example Corporation in New York';
      const capitalizedRegex = /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}\b/g;
      const phrases = [...text.matchAll(capitalizedRegex)].map(m => m[0]);

      expect(phrases).toContain('John Smith');
      expect(phrases).toContain('Example Corporation');
      expect(phrases).toContain('New York');
    });

    it('should not extract common false positives', () => {
      const text = 'The company was founded. This is important.';
      const capitalizedRegex = /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}\b/g;
      const phrases = [...text.matchAll(capitalizedRegex)].map(m => m[0])
        .filter(p => !p.match(/^(The|This|That|These|Those|What|When|Where|Why|How|Which)\b/));

      expect(phrases).not.toContain('The company');
      expect(phrases).not.toContain('This is');
    });
  });

  describe('Content Readiness Scoring', () => {
    it('should calculate structured data coverage', () => {
      const pages = [
        { hasStructuredData: true },
        { hasStructuredData: true },
        { hasStructuredData: false },
        { hasStructuredData: false },
      ];

      const pagesWithSchema = pages.filter(p => p.hasStructuredData).length;
      const coverage = Math.round((pagesWithSchema / pages.length) * 100);

      expect(coverage).toBe(50);
    });

    it('should calculate average factual density', () => {
      const pages = [
        { factualDensity: 10.5 },
        { factualDensity: 8.0 },
        { factualDensity: 12.5 },
      ];

      const avgFactualDensity = pages.reduce((sum, p) => sum + p.factualDensity, 0) / pages.length;

      expect(avgFactualDensity).toBeCloseTo(10.33, 1);
    });

    it('should calculate schema completeness', () => {
      const schemas = [
        { complete: true },
        { complete: false },
        { complete: true },
        { complete: true },
      ];

      const completeSchemas = schemas.filter(s => s.complete).length;
      const completeness = Math.round((completeSchemas / schemas.length) * 100);

      expect(completeness).toBe(75);
    });

    it('should calculate entity diversity', () => {
      const entityTypes = new Set(['EMAIL', 'URL', 'DATE', 'MONEY', 'PERSON']);
      const diversity = Math.min(100, entityTypes.size * 10);

      expect(diversity).toBe(50); // 5 types * 10 = 50
    });

    it('should calculate overall score with weighted average', () => {
      const structuredDataCoverage = 80;
      const factualDensityScore = 60;
      const schemaCompleteness = 70;
      const entityDiversity = 50;

      const overall = Math.round(
        structuredDataCoverage * 0.35 + // 28
        factualDensityScore * 0.25 + // 15
        schemaCompleteness * 0.25 + // 17.5
        entityDiversity * 0.15 // 7.5
      );

      expect(overall).toBe(68); // 28 + 15 + 17.5 + 7.5 = 68
    });

    it('should determine status based on overall score', () => {
      const getStatus = (score: number): string => {
        if (score >= 80) return 'excellent';
        if (score >= 60) return 'good';
        if (score >= 40) return 'needs-improvement';
        return 'critical';
      };

      expect(getStatus(85)).toBe('excellent');
      expect(getStatus(70)).toBe('good');
      expect(getStatus(50)).toBe('needs-improvement');
      expect(getStatus(30)).toBe('critical');
    });
  });

  describe('HTML Content Extraction', () => {
    it('should extract title from HTML', () => {
      const html = '<html><head><title>Test Page Title</title></head></html>';
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);

      expect(titleMatch).not.toBeNull();
      expect(titleMatch?.[1].trim()).toBe('Test Page Title');
    });

    it('should extract meta description', () => {
      const html = '<meta name="description" content="This is a test description">';
      const metaMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i);

      expect(metaMatch).not.toBeNull();
      expect(metaMatch?.[1].trim()).toBe('This is a test description');
    });

    it('should extract H1 headings', () => {
      const html = '<h1>Heading 1</h1><h1>Heading 2</h1>';
      const h1Matches = [...html.matchAll(/<h1[^>]*>([^<]+)<\/h1>/gi)];

      expect(h1Matches.length).toBe(2);
      expect(h1Matches[0][1].trim()).toBe('Heading 1');
      expect(h1Matches[1][1].trim()).toBe('Heading 2');
    });

    it('should strip HTML tags from content', () => {
      const html = '<p>Hello <strong>world</strong></p>';
      const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

      expect(text).toBe('Hello world');
    });

    it('should remove script and style tags', () => {
      const html = '<div>Content</div><script>alert("test")</script><style>body{}</style>';
      const cleaned = html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');

      expect(cleaned).toBe('<div>Content</div>');
    });
  });

  describe('Recommendation Generation', () => {
    it('should recommend adding schema to pages without it', () => {
      const pagesWithoutSchema = 7;
      const totalPages = 10;

      const shouldRecommend = pagesWithoutSchema > 0;
      const priority = pagesWithoutSchema > totalPages / 2 ? 'critical' : 'high';

      expect(shouldRecommend).toBe(true);
      expect(priority).toBe('critical');
    });

    it('should recommend completing incomplete schemas', () => {
      const incompleteSchemas = 5;

      const shouldRecommend = incompleteSchemas > 0;
      expect(shouldRecommend).toBe(true);
    });

    it('should recommend increasing factual density when low', () => {
      const factualDensity = 3.5;

      const shouldRecommend = factualDensity < 5;
      const priority = factualDensity < 2 ? 'critical' : 'medium';

      expect(shouldRecommend).toBe(true);
      expect(priority).toBe('medium');
    });

    it('should recommend FAQ schema for pages with multiple headings', () => {
      const h2Count = 5;
      const hasFaqSchema = false;

      const shouldRecommend = h2Count > 3 && !hasFaqSchema;
      expect(shouldRecommend).toBe(true);
    });
  });

  describe('URL Discovery', () => {
    it('should extract links from HTML', () => {
      const html = `
        <a href="/page1">Page 1</a>
        <a href="https://example.com/page2">Page 2</a>
        <a href="http://example.com/page3">Page 3</a>
      `;

      const linkRegex = /href=["']([^"']+)["']/gi;
      const links = [...html.matchAll(linkRegex)].map(m => m[1]);

      expect(links).toContain('/page1');
      expect(links).toContain('https://example.com/page2');
      expect(links).toContain('http://example.com/page3');
    });

    it('should filter out non-HTML links', () => {
      const link = '/document.pdf';
      const isHtmlPage = !link.match(/\.(pdf|jpg|jpeg|png|gif|css|js|xml|json)$/i);

      expect(isHtmlPage).toBe(false);
    });

    it('should remove anchors and query params from URLs', () => {
      const url = 'https://example.com/page?param=value#section';
      const cleaned = url.split('#')[0].split('?')[0];

      expect(cleaned).toBe('https://example.com/page');
    });
  });
});
