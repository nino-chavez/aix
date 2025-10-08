/**
 * Citation parser for extracting URLs and citations from LLM responses
 * Handles multiple citation formats: markdown links, numbered citations, plain URLs
 */

import type { Citation } from '@/lib/api/llm-client-base';

export interface ParsedCitation extends Citation {
  sourceText?: string; // The original text context where citation was found
  citationType: 'markdown' | 'numbered' | 'plain_url' | 'inline';
}

export class CitationParser {
  // Regex patterns for different citation formats
  private static readonly PATTERNS = {
    // Markdown links: [text](url)
    markdown: /\[([^\]]+)\]\(([^)]+)\)/g,

    // Numbered citations: [1], [2], etc.
    numbered: /\[(\d+)\]/g,

    // Plain URLs
    url: /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*)/gi,

    // Footnote-style citations
    footnote: /\^?\[([^\]]+)\]:\s*(https?:\/\/[^\s]+)/g,
  };

  /**
   * Parse all citations from response text
   */
  static parse(responseText: string): ParsedCitation[] {
    const citations: ParsedCitation[] = [];
    const seenUrls = new Set<string>();

    // 1. Extract markdown links
    const markdownCitations = this.extractMarkdownLinks(responseText);
    markdownCitations.forEach((cite) => {
      if (!seenUrls.has(cite.url)) {
        citations.push(cite);
        seenUrls.add(cite.url);
      }
    });

    // 2. Extract plain URLs
    const plainUrls = this.extractPlainUrls(responseText);
    plainUrls.forEach((cite) => {
      if (!seenUrls.has(cite.url)) {
        citations.push(cite);
        seenUrls.add(cite.url);
      }
    });

    // 3. Extract footnote-style citations
    const footnoteCitations = this.extractFootnotes(responseText);
    footnoteCitations.forEach((cite) => {
      if (!seenUrls.has(cite.url)) {
        citations.push(cite);
        seenUrls.add(cite.url);
      }
    });

    // Sort by position in text
    return citations.sort((a, b) => a.position - b.position);
  }

  /**
   * Extract markdown-style links: [text](url)
   */
  private static extractMarkdownLinks(text: string): ParsedCitation[] {
    const citations: ParsedCitation[] = [];
    let match;
    let position = 0;

    const regex = new RegExp(this.PATTERNS.markdown);
    while ((match = regex.exec(text)) !== null) {
      const [fullMatch, linkText, url] = match;

      // Skip non-http URLs (anchors, mailto, etc.)
      if (!url.startsWith('http')) continue;

      citations.push({
        url: this.normalizeUrl(url),
        domain: this.extractDomain(url),
        title: linkText,
        snippet: this.extractSnippet(text, match.index, 200),
        position: ++position,
        sourceText: fullMatch,
        citationType: 'markdown',
      });
    }

    return citations;
  }

  /**
   * Extract plain URLs from text
   */
  private static extractPlainUrls(text: string): ParsedCitation[] {
    const citations: ParsedCitation[] = [];
    let match;
    let position = 0;

    const regex = new RegExp(this.PATTERNS.url);
    while ((match = regex.exec(text)) !== null) {
      const url = match[0];

      citations.push({
        url: this.normalizeUrl(url),
        domain: this.extractDomain(url),
        snippet: this.extractSnippet(text, match.index, 200),
        position: ++position,
        sourceText: url,
        citationType: 'plain_url',
      });
    }

    return citations;
  }

  /**
   * Extract footnote-style citations: [1]: https://example.com
   */
  private static extractFootnotes(text: string): ParsedCitation[] {
    const citations: ParsedCitation[] = [];
    let match;
    let position = 0;

    const regex = new RegExp(this.PATTERNS.footnote);
    while ((match = regex.exec(text)) !== null) {
      const [fullMatch, reference, url] = match;

      citations.push({
        url: this.normalizeUrl(url),
        domain: this.extractDomain(url),
        title: reference,
        snippet: this.extractSnippet(text, match.index, 200),
        position: ++position,
        sourceText: fullMatch,
        citationType: 'numbered',
      });
    }

    return citations;
  }

  /**
   * Extract domain from URL
   */
  private static extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      // Fallback for malformed URLs
      const match = url.match(/^(?:https?:\/\/)?(?:www\.)?([^\/]+)/);
      return match ? match[1] : url;
    }
  }

  /**
   * Extract surrounding context snippet
   */
  private static extractSnippet(
    text: string,
    position: number,
    maxLength: number = 200
  ): string {
    const start = Math.max(0, position - maxLength / 2);
    const end = Math.min(text.length, position + maxLength / 2);

    let snippet = text.substring(start, end).trim();

    // Add ellipsis if truncated
    if (start > 0) snippet = '...' + snippet;
    if (end < text.length) snippet = snippet + '...';

    return snippet;
  }

  /**
   * Normalize URL (remove tracking parameters, fragments, etc.)
   */
  private static normalizeUrl(url: string): string {
    try {
      const urlObj = new URL(url);

      // Remove common tracking parameters
      const trackingParams = [
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'utm_term',
        'utm_content',
        'fbclid',
        'gclid',
        'ref',
      ];

      trackingParams.forEach((param) => {
        urlObj.searchParams.delete(param);
      });

      // Remove fragment
      urlObj.hash = '';

      return urlObj.toString();
    } catch {
      // Return original if parsing fails
      return url;
    }
  }

  /**
   * Group citations by domain
   */
  static groupByDomain(
    citations: ParsedCitation[]
  ): Map<string, ParsedCitation[]> {
    const grouped = new Map<string, ParsedCitation[]>();

    citations.forEach((citation) => {
      const domain = citation.domain;
      if (!grouped.has(domain)) {
        grouped.set(domain, []);
      }
      grouped.get(domain)!.push(citation);
    });

    return grouped;
  }

  /**
   * Get top N cited domains
   */
  static getTopDomains(
    citations: ParsedCitation[],
    topN: number = 10
  ): Array<{ domain: string; count: number }> {
    const domainCounts = new Map<string, number>();

    citations.forEach((citation) => {
      const count = domainCounts.get(citation.domain) || 0;
      domainCounts.set(citation.domain, count + 1);
    });

    return Array.from(domainCounts.entries())
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, topN);
  }

  /**
   * Calculate citation density (citations per 100 words)
   */
  static calculateCitationDensity(
    responseText: string,
    citations: ParsedCitation[]
  ): number {
    const wordCount = responseText.split(/\s+/).length;
    return (citations.length / wordCount) * 100;
  }
}
