/**
 * JSON-LD Extraction Service
 * Phase 8: Source Intelligence - Week 2
 *
 * Extract structured data (JSON-LD) from web pages
 */

import * as cheerio from 'cheerio';
import type {
  ExtractedStructuredData,
  JsonLdExtractionResult,
  SchemaType,
  MarkupFormat,
} from '@/types/structured-data';
import { normalizeSchemaType, createStructuredDataError } from '@/types/structured-data';

// =====================================================
// Configuration
// =====================================================

const DEFAULT_TIMEOUT = 10000; // 10 seconds
const DEFAULT_USER_AGENT = 'AIQ-StructuredData-Bot/1.0';

// =====================================================
// URL Fetching
// =====================================================

/**
 * Fetch HTML content from URL
 */
async function fetchUrl(url: string, timeout: number = DEFAULT_TIMEOUT): Promise<string> {
  console.log('[JSON-LD Extraction] Fetching URL:', url);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(url, {
      headers: {
        'User-Agent': DEFAULT_USER_AGENT,
        'Accept': 'text/html',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw createStructuredDataError(
        'URL_FETCH_ERROR',
        `Failed to fetch URL: ${response.status} ${response.statusText}`
      );
    }

    const html = await response.text();

    console.log('[JSON-LD Extraction] Fetched', html.length, 'bytes');

    return html;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw createStructuredDataError('URL_FETCH_ERROR', `Request timeout after ${timeout}ms`);
    }

    if (error instanceof Error && error.name === 'StructuredDataError') {
      throw error;
    }

    console.error('[JSON-LD Extraction] Fetch error:', error);

    throw createStructuredDataError(
      'URL_FETCH_ERROR',
      `Failed to fetch URL: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

// =====================================================
// JSON-LD Extraction
// =====================================================

/**
 * Extract JSON-LD from HTML
 */
export function extractJsonLd(html: string): JsonLdExtractionResult {
  console.log('[JSON-LD Extraction] Parsing HTML for JSON-LD');

  const $ = cheerio.load(html);
  const items: Array<{ type: string | string[]; data: Record<string, unknown> }> = [];

  // Find all script tags with type="application/ld+json"
  $('script[type="application/ld+json"]').each((_index: number, element: any) => {
    try {
      const jsonText = $(element).html();

      if (!jsonText) {
        return; // Skip empty scripts
      }

      // Parse JSON
      const data = JSON.parse(jsonText);

      // Handle arrays (multiple items in one script tag)
      if (Array.isArray(data)) {
        for (const item of data) {
          if (item['@type']) {
            items.push({
              type: item['@type'],
              data: item,
            });
          }
        }
      } else if (data['@type']) {
        // Single item
        items.push({
          type: data['@type'],
          data,
        });
      }
    } catch (error) {
      console.warn('[JSON-LD Extraction] Failed to parse JSON-LD:', error);
      // Continue with next script tag
    }
  });

  console.log('[JSON-LD Extraction] Found', items.length, 'JSON-LD items');

  return {
    found: items.length > 0,
    items,
  };
}

/**
 * Extract page title from HTML
 */
export function extractPageTitle(html: string): string {
  const $ = cheerio.load(html);

  // Try <title> tag first
  const titleTag = $('title').text().trim();
  if (titleTag) {
    return titleTag;
  }

  // Try Open Graph title
  const ogTitle = $('meta[property="og:title"]').attr('content');
  if (ogTitle) {
    return ogTitle;
  }

  // Try first <h1>
  const h1 = $('h1').first().text().trim();
  if (h1) {
    return h1;
  }

  return 'Untitled Page';
}

// =====================================================
// Full Extraction Workflow
// =====================================================

/**
 * Extract structured data from URL (full workflow)
 */
export async function extractStructuredDataFromUrl(
  url: string,
  options: {
    timeout?: number;
    extractAll?: boolean; // Extract all items or just first
  } = {}
): Promise<ExtractedStructuredData> {
  const { timeout = DEFAULT_TIMEOUT, extractAll = false } = options;

  console.log('[JSON-LD Extraction] Extracting from URL:', url);

  // Fetch HTML
  const html = await fetchUrl(url, timeout);

  // Extract page title
  const pageTitle = extractPageTitle(html);

  // Extract JSON-LD
  const jsonLdResult = extractJsonLd(html);

  if (!jsonLdResult.found) {
    console.log('[JSON-LD Extraction] No structured data found');

    return {
      url,
      pageTitle,
      items: [],
    };
  }

  // Convert to items array
  const items = jsonLdResult.items
    .slice(0, extractAll ? undefined : 1) // Take all or just first
    .map((item) => ({
      schemaType: normalizeSchemaType(item.type),
      data: item.data,
      format: 'json-ld' as MarkupFormat,
    }));

  console.log('[JSON-LD Extraction] Extracted', items.length, 'items');

  return {
    url,
    pageTitle,
    items,
  };
}

/**
 * Batch extract structured data from multiple URLs
 */
export async function batchExtractStructuredData(
  urls: string[],
  options: {
    timeout?: number;
    extractAll?: boolean;
    concurrency?: number; // Max concurrent requests
  } = {}
): Promise<ExtractedStructuredData[]> {
  const { concurrency = 5 } = options;

  console.log('[JSON-LD Extraction] Batch extracting from', urls.length, 'URLs');

  const results: ExtractedStructuredData[] = [];

  // Process in batches to respect concurrency limit
  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);

    console.log(
      '[JSON-LD Extraction] Processing batch',
      Math.floor(i / concurrency) + 1,
      'of',
      Math.ceil(urls.length / concurrency)
    );

    const batchResults = await Promise.allSettled(
      batch.map((url) => extractStructuredDataFromUrl(url, options))
    );

    for (const result of batchResults) {
      if (result.status === 'fulfilled') {
        results.push(result.value);
      } else {
        console.error('[JSON-LD Extraction] Failed to extract from URL:', result.reason);
        // Add empty result to maintain order
        results.push({
          url: 'unknown',
          pageTitle: 'Error',
          items: [],
        });
      }
    }

    // Rate limit: wait 1 second between batches
    if (i + concurrency < urls.length) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  console.log('[JSON-LD Extraction] Batch complete:', results.length, 'results');

  return results;
}

/**
 * Check if URL has structured data (quick check)
 */
export async function hasStructuredData(url: string, timeout: number = DEFAULT_TIMEOUT): Promise<boolean> {
  try {
    const html = await fetchUrl(url, timeout);
    const result = extractJsonLd(html);
    return result.found;
  } catch (error) {
    console.error('[JSON-LD Extraction] Error checking structured data:', error);
    return false;
  }
}

/**
 * Get structured data types from URL (quick check)
 */
export async function getStructuredDataTypes(
  url: string,
  timeout: number = DEFAULT_TIMEOUT
): Promise<SchemaType[]> {
  try {
    const html = await fetchUrl(url, timeout);
    const result = extractJsonLd(html);

    const types = result.items.map((item) => normalizeSchemaType(item.type));

    return [...new Set(types)]; // Deduplicate
  } catch (error) {
    console.error('[JSON-LD Extraction] Error getting structured data types:', error);
    return [];
  }
}
