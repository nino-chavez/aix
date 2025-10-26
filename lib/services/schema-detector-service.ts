/**
 * Schema Detector Service
 *
 * Detects Schema.org markup, extracts entities, and scores content readiness
 * Feature 7: Structured Data Audit
 */

import type {
  SchemaAuditInput,
  SchemaAuditResult,
  PageAnalysis,
  DetectedSchema,
  NamedEntity,
  ContentReadinessScore,
  SchemaRecommendation,
  SchemaType,
  EntityType,
} from '@/types/schema-detection';
import { SCHEMA_RECOMMENDED_PROPERTIES } from '@/types/schema-detection';

/**
 * Perform structured data audit for a domain
 */
export async function auditStructuredData(
  input: SchemaAuditInput
): Promise<SchemaAuditResult> {
  const { organizationId, domain, pagesToCrawl = 10, includeSubpages = true } = input;

  // Step 1: Discover pages to crawl
  const pagesToAnalyze = await discoverPages(domain, pagesToCrawl, includeSubpages);

  // Step 2: Analyze each page
  const pageAnalyses: PageAnalysis[] = [];

  for (const url of pagesToAnalyze) {
    try {
      const analysis = await analyzePage(url);
      pageAnalyses.push(analysis);
    } catch (error) {
      console.error(`Error analyzing page ${url}:`, error);
      // Continue with other pages
    }
  }

  // Step 3: Calculate aggregate metrics
  const schemaTypesFound = new Set<SchemaType>();
  let totalSchemas = 0;
  let totalEntities = 0;
  const uniqueEntities = new Set<string>();
  const entityTypeDistribution: { [key in EntityType]?: number } = {};

  for (const page of pageAnalyses) {
    for (const schema of page.schemas) {
      schemaTypesFound.add(schema.type);
      totalSchemas++;
    }

    for (const entity of page.entities) {
      totalEntities++;
      uniqueEntities.add(entity.text.toLowerCase());
      entityTypeDistribution[entity.type] = (entityTypeDistribution[entity.type] || 0) + 1;
    }
  }

  const entityStats = {
    totalEntities,
    uniqueEntities: uniqueEntities.size,
    entityTypeDistribution,
    averageEntitiesPerPage: pageAnalyses.length > 0 ? Math.round((totalEntities / pageAnalyses.length) * 10) / 10 : 0,
  };

  // Step 4: Calculate content readiness score
  const contentReadinessScore = calculateContentReadinessScore(pageAnalyses);

  // Step 5: Generate recommendations
  const recommendations = generateSchemaRecommendations(pageAnalyses, contentReadinessScore);

  return {
    organizationId,
    domain,
    pageAnalyses,
    contentReadinessScore,
    schemaTypesFound: Array.from(schemaTypesFound),
    totalSchemas,
    entityStats,
    recommendations,
    analyzedAt: new Date(),
  };
}

/**
 * Discover pages to crawl
 */
async function discoverPages(
  domain: string,
  maxPages: number,
  includeSubpages: boolean
): Promise<string[]> {
  const normalizedDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const baseUrl = `https://${normalizedDomain}`;

  const pagesToCrawl: string[] = [baseUrl]; // Start with homepage

  if (!includeSubpages || maxPages <= 1) {
    return pagesToCrawl.slice(0, maxPages);
  }

  // Fetch homepage and extract links
  try {
    const response = await fetch(baseUrl, {
      headers: { 'User-Agent': 'AIQ-Schema-Auditor/1.0' },
    });

    if (!response.ok) {
      return pagesToCrawl;
    }

    const html = await response.text();

    // Extract links from HTML (simple regex approach)
    const linkRegex = /href=["']([^"']+)["']/gi;
    let match;

    while ((match = linkRegex.exec(html)) !== null) {
      const href = match[1];

      // Filter for same-domain links
      if (
        href.startsWith('/') ||
        href.startsWith(baseUrl) ||
        href.startsWith(`http://${normalizedDomain}`) ||
        href.startsWith(`https://${normalizedDomain}`)
      ) {
        let fullUrl = href;

        if (href.startsWith('/')) {
          fullUrl = `${baseUrl}${href}`;
        }

        // Remove anchors and query params
        fullUrl = fullUrl.split('#')[0].split('?')[0];

        // Avoid duplicates and non-HTML pages
        if (
          !pagesToCrawl.includes(fullUrl) &&
          !fullUrl.match(/\.(pdf|jpg|jpeg|png|gif|css|js|xml|json)$/i)
        ) {
          pagesToCrawl.push(fullUrl);

          if (pagesToCrawl.length >= maxPages) {
            break;
          }
        }
      }
    }
  } catch (error) {
    console.error(`Error discovering pages for ${domain}:`, error);
  }

  return pagesToCrawl.slice(0, maxPages);
}

/**
 * Analyze a single page
 */
async function analyzePage(url: string): Promise<PageAnalysis> {
  // Fetch page HTML
  const response = await fetch(url, {
    headers: { 'User-Agent': 'AIQ-Schema-Auditor/1.0' },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const html = await response.text();

  // Extract Schema.org markup
  const schemas = extractSchemas(html);

  // Extract text content (remove HTML tags)
  const textContent = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Extract entities
  const entities = extractEntities(textContent);

  // Extract title
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';

  // Extract meta description
  const metaDescMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i);
  const metaDescription = metaDescMatch ? metaDescMatch[1].trim() : undefined;

  // Extract headings
  const h1Matches = html.matchAll(/<h1[^>]*>([^<]+)<\/h1>/gi);
  const h2Matches = html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/gi);
  const h3Matches = html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/gi);

  const headings = {
    h1: Array.from(h1Matches).map(m => m[1].trim()),
    h2: Array.from(h2Matches).map(m => m[1].trim()),
    h3: Array.from(h3Matches).map(m => m[1].trim()),
  };

  // Calculate metrics
  const contentLength = textContent.length;
  const wordCount = textContent.split(/\s+/).length;
  const factualDensity = wordCount > 0 ? Math.round((entities.length / wordCount) * 100 * 10) / 10 : 0;

  return {
    url,
    title,
    contentLength,
    wordCount,
    schemas,
    entities,
    factualDensity,
    hasStructuredData: schemas.length > 0,
    headings,
    metaDescription,
    analyzedAt: new Date(),
  };
}

/**
 * Extract Schema.org markup from HTML (JSON-LD format)
 */
function extractSchemas(html: string): DetectedSchema[] {
  const schemas: DetectedSchema[] = [];

  // Find all JSON-LD script tags
  const jsonLdRegex = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;

  while ((match = jsonLdRegex.exec(html)) !== null) {
    try {
      const jsonContent = match[1].trim();
      const schemaData = JSON.parse(jsonContent);

      // Handle both single schema and array of schemas
      const schemasToProcess = Array.isArray(schemaData) ? schemaData : [schemaData];

      for (const schema of schemasToProcess) {
        const type = schema['@type'] as SchemaType;

        if (!type) continue;

        // Extract properties present
        const properties = Object.keys(schema).filter(key => !key.startsWith('@'));

        // Get recommended properties for this schema type
        const recommendedProps = SCHEMA_RECOMMENDED_PROPERTIES[type] || [];
        const missingProperties = recommendedProps.filter(prop => !properties.includes(prop));
        const complete = missingProperties.length === 0;

        schemas.push({
          type,
          json: schema,
          properties,
          complete,
          missingProperties,
        });
      }
    } catch (error) {
      // Invalid JSON, skip
      console.error('Error parsing JSON-LD:', error);
    }
  }

  return schemas;
}

/**
 * Extract named entities from text content
 * Uses simple pattern-based extraction
 */
function extractEntities(text: string): NamedEntity[] {
  const entities: NamedEntity[] = [];

  // Email addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  let match;
  while ((match = emailRegex.exec(text)) !== null) {
    entities.push({
      text: match[0],
      type: 'EMAIL',
      confidence: 0.95,
      positions: [match.index],
    });
  }

  // URLs
  const urlRegex = /https?:\/\/[^\s]+/g;
  while ((match = urlRegex.exec(text)) !== null) {
    entities.push({
      text: match[0],
      type: 'URL',
      confidence: 0.95,
      positions: [match.index],
    });
  }

  // Dates (simple patterns: Jan 2024, 2024-01-01, January 1, 2024, etc.)
  const dateRegex = /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g;
  while ((match = dateRegex.exec(text)) !== null) {
    entities.push({
      text: match[0],
      type: 'DATE',
      confidence: 0.9,
      positions: [match.index],
    });
  }

  // Money ($100, $1,000.00, etc.)
  const moneyRegex = /\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?/g;
  while ((match = moneyRegex.exec(text)) !== null) {
    entities.push({
      text: match[0],
      type: 'MONEY',
      confidence: 0.95,
      positions: [match.index],
    });
  }

  // Percentages (50%, 12.5%, etc.)
  const percentRegex = /\d+(?:\.\d+)?%/g;
  while ((match = percentRegex.exec(text)) !== null) {
    entities.push({
      text: match[0],
      type: 'PERCENT',
      confidence: 0.95,
      positions: [match.index],
    });
  }

  // Capitalized phrases (potential person/organization names)
  // Match 2-4 consecutive capitalized words
  const capitalizedRegex = /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}\b/g;
  while ((match = capitalizedRegex.exec(text)) !== null) {
    const phrase = match[0];

    // Skip common false positives
    if (!phrase.match(/^(The|This|That|These|Those|What|When|Where|Why|How|Which)\b/)) {
      // Heuristic: 2 words = likely person, 3+ words = likely organization
      const wordCount = phrase.split(/\s+/).length;
      const type: EntityType = wordCount === 2 ? 'PERSON' : 'ORGANIZATION';

      entities.push({
        text: phrase,
        type,
        confidence: 0.7, // Lower confidence for pattern-based extraction
        positions: [match.index],
      });
    }
  }

  return entities;
}

/**
 * Calculate content readiness score
 */
function calculateContentReadinessScore(pages: PageAnalysis[]): ContentReadinessScore {
  if (pages.length === 0) {
    return {
      overall: 0,
      structuredDataCoverage: 0,
      factualDensity: 0,
      schemaCompleteness: 0,
      entityDiversity: 0,
      status: 'critical',
    };
  }

  // Structured Data Coverage: % of pages with Schema.org
  const pagesWithSchema = pages.filter(p => p.hasStructuredData).length;
  const structuredDataCoverage = Math.round((pagesWithSchema / pages.length) * 100);

  // Factual Density: Average entities per 100 words
  const avgFactualDensity = pages.reduce((sum, p) => sum + p.factualDensity, 0) / pages.length;
  const factualDensityScore = Math.min(100, Math.round(avgFactualDensity * 2)); // Scale: 50 entities/100 words = 100

  // Schema Completeness: % of schemas with all recommended properties
  const allSchemas = pages.flatMap(p => p.schemas);
  const completeSchemas = allSchemas.filter(s => s.complete).length;
  const schemaCompleteness = allSchemas.length > 0 ? Math.round((completeSchemas / allSchemas.length) * 100) : 0;

  // Entity Diversity: Variety of entity types
  const entityTypes = new Set<EntityType>();
  for (const page of pages) {
    for (const entity of page.entities) {
      entityTypes.add(entity.type);
    }
  }
  const entityDiversity = Math.min(100, entityTypes.size * 10); // Max 10 types = 100

  // Overall score (weighted average)
  const overall = Math.round(
    structuredDataCoverage * 0.35 + // 35% weight
    factualDensityScore * 0.25 + // 25% weight
    schemaCompleteness * 0.25 + // 25% weight
    entityDiversity * 0.15 // 15% weight
  );

  // Determine status
  let status: ContentReadinessScore['status'];
  if (overall >= 80) {
    status = 'excellent';
  } else if (overall >= 60) {
    status = 'good';
  } else if (overall >= 40) {
    status = 'needs-improvement';
  } else {
    status = 'critical';
  }

  return {
    overall,
    structuredDataCoverage,
    factualDensity: Math.round(avgFactualDensity * 10) / 10,
    schemaCompleteness,
    entityDiversity,
    status,
  };
}

/**
 * Generate schema recommendations
 */
function generateSchemaRecommendations(
  pages: PageAnalysis[],
  score: ContentReadinessScore
): SchemaRecommendation[] {
  const recommendations: SchemaRecommendation[] = [];

  // Recommendation: Add Schema.org to pages without it
  const pagesWithoutSchema = pages.filter(p => !p.hasStructuredData);
  if (pagesWithoutSchema.length > 0) {
    recommendations.push({
      type: 'add_schema',
      priority: pagesWithoutSchema.length > pages.length / 2 ? 'critical' : 'high',
      description: `${pagesWithoutSchema.length} pages lack Schema.org markup. AI systems rely on structured data for accurate content understanding.`,
      affectedPages: pagesWithoutSchema.slice(0, 5).map(p => p.url),
      expectedImpact: 'Improve content discovery and rich snippet eligibility in AI-generated answers',
      implementationSteps: [
        'Identify page type (Article, Product, Organization, etc.)',
        'Generate JSON-LD schema using schema.org validator',
        'Add schema to <head> section of each page',
        'Test with Google Rich Results Test tool',
      ],
    });
  }

  // Recommendation: Complete missing properties in existing schemas
  const incompleteSchemas = pages.flatMap(p =>
    p.schemas.filter(s => !s.complete).map(s => ({ page: p.url, schema: s }))
  );

  if (incompleteSchemas.length > 0) {
    recommendations.push({
      type: 'complete_schema',
      priority: 'high',
      description: `${incompleteSchemas.length} schemas are missing recommended properties. Complete schemas improve AI understanding.`,
      affectedPages: [...new Set(incompleteSchemas.slice(0, 5).map(s => s.page))],
      expectedImpact: 'Enhance schema richness and AI comprehension of content',
      implementationSteps: [
        'Review missing properties for each schema type',
        'Add missing properties (image, description, author, etc.)',
        'Validate schema completeness with schema.org validator',
      ],
    });
  }

  // Recommendation: Increase factual density
  if (score.factualDensity < 5) {
    const lowDensityPages = pages.filter(p => p.factualDensity < 5);

    recommendations.push({
      type: 'increase_factual_density',
      priority: score.factualDensity < 2 ? 'critical' : 'medium',
      description: `Average factual density is ${score.factualDensity} entities per 100 words (target: 10+). AI systems favor fact-dense content.`,
      affectedPages: lowDensityPages.slice(0, 5).map(p => p.url),
      expectedImpact: 'Increase citation likelihood by improving content informational value',
      implementationSteps: [
        'Add specific facts, dates, statistics, and expert quotes',
        'Include product specs, pricing, and comparisons',
        'Reference authoritative sources with links',
        'Use named entities (people, organizations, locations)',
      ],
    });
  }

  // Recommendation: Add FAQ schema
  const pagesWithH2OrH3 = pages.filter(p => p.headings.h2.length > 3 || p.headings.h3.length > 3);
  const hasFaqSchema = pages.some(p => p.schemas.some(s => s.type === 'FAQPage'));

  if (pagesWithH2OrH3.length > 0 && !hasFaqSchema) {
    recommendations.push({
      type: 'add_faq_schema',
      priority: 'medium',
      description: `${pagesWithH2OrH3.length} pages have multiple headings that could be FAQ sections. FAQ schema improves AI answer quality.`,
      affectedPages: pagesWithH2OrH3.slice(0, 3).map(p => p.url),
      suggestedSchemaType: 'FAQPage',
      expectedImpact: 'Appear in FAQ-style AI responses and voice assistant answers',
      implementationSteps: [
        'Convert existing Q&A sections to FAQ schema',
        'Use mainEntity array with Question/Answer pairs',
        'Include detailed, comprehensive answers',
        'Validate with Google Rich Results Test',
      ],
    });
  }

  return recommendations;
}
