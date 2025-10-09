/**
 * Brand Mention Service
 *
 * Extracts and analyzes brand mentions from LLM responses using Claude AI.
 * Tracks sentiment, positioning, and citation context for brand intelligence.
 */

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';
import { getNarrativeService } from './narrative-service';

// =====================================================
// Types
// =====================================================

export interface BrandDefinition {
  id: string;
  org_id: string;
  brand_name: string;
  aliases: string[];
  is_your_brand: boolean;
  is_competitor: boolean;
  category?: string;
  domain?: string;
  description?: string;
}

export interface BrandMention {
  brand_id?: string;
  brand_name: string;
  mention_type: 'explicit' | 'implicit' | 'competitor_context';
  position_in_response: number;
  context_snippet: string;
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  sentiment_score: number; // -1 to 1
  confidence_score: number; // 0 to 1
  was_cited: boolean;
  citation_id?: string;
}

interface BrandMentionAnalysis {
  mentions: BrandMention[];
  analysis_timestamp: string;
  model_used: string;
}

export interface BrandVisibilityScore {
  score: number; // 0-100
  mention_count: number;
  citation_count: number;
  citation_rate: number;
  avg_sentiment: number;
  grade: string;
}

// =====================================================
// Brand Mention Service
// =====================================================

export class BrandMentionService {
  private anthropic: Anthropic;
  private supabase: Awaited<ReturnType<typeof createClient>>;

  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
    // Supabase client will be initialized lazily
    this.supabase = null as any; // Will be set on first use
  }

  private async getSupabase() {
    if (!this.supabase) {
      this.supabase = await createClient();
    }
    return this.supabase;
  }

  /**
   * Extract brand mentions from an LLM response
   */
  async extractMentions(
    responseId: string,
    responseText: string,
    orgId: string
  ): Promise<BrandMention[]> {
    // 1. Get brand watchlist for this organization
    const brands = await this.getBrandWatchlist(orgId);

    if (brands.length === 0) {
      console.log(`No brands to track for org ${orgId}`);
      return [];
    }

    // 2. Use Claude to extract mentions
    const analysis = await this.analyzeBrandMentions(responseText, brands);

    // 3. Check for citations
    const enrichedMentions = await this.enrichWithCitations(
      responseId,
      analysis.mentions
    );

    // 4. Save mentions to database
    const savedMentions = await this.saveMentions(responseId, orgId, enrichedMentions);

    // 5. Extract narratives from mentions (fire-and-forget)
    const narrativeService = getNarrativeService();
    Promise.all(
      savedMentions.map(async (mention) => {
        try {
          await narrativeService.extractNarratives(
            mention.id,
            mention.brand_name,
            mention.context_snippet,
            orgId
          );
        } catch (error) {
          console.error(`Failed to extract narratives for mention ${mention.id}:`, error);
        }
      })
    ).catch((error) => {
      console.error('Narrative extraction failed:', error);
    });

    return enrichedMentions;
  }

  /**
   * Get brand watchlist for an organization
   */
  private async getBrandWatchlist(orgId: string): Promise<BrandDefinition[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('brand_definitions')
      .select('*')
      .eq('org_id', orgId);

    if (error) {
      console.error('Error fetching brand watchlist:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Use Claude to analyze brand mentions in response text
   */
  private async analyzeBrandMentions(
    responseText: string,
    brands: BrandDefinition[]
  ): Promise<BrandMentionAnalysis> {
    const brandList = brands.map((b) => ({
      name: b.brand_name,
      aliases: b.aliases,
      is_your_brand: b.is_your_brand,
      is_competitor: b.is_competitor,
      category: b.category,
    }));

    const prompt = `You are analyzing an AI-generated response for brand mentions.

**Task**: Identify all mentions of the following brands in the text. For each mention, extract detailed information about how the brand is referenced, the sentiment, and the context.

**Brands to track**:
${JSON.stringify(brandList, null, 2)}

**Instructions**:
1. Scan the entire response text for ANY reference to these brands
2. Consider direct mentions (brand name stated) AND indirect mentions (e.g., "their platform", "this company")
3. For each mention found, extract:
   - **brand_name**: Exact brand name from the watchlist that was mentioned
   - **mention_type**: One of:
     - "explicit": Brand name directly stated (e.g., "OpenAI offers...")
     - "implicit": Brand referred to indirectly (e.g., "their AI platform")
     - "competitor_context": Mentioned alongside other brands for comparison
   - **position**: Character index where the mention starts in the text
   - **context_snippet**: Extract 150 characters before and 150 after the mention
   - **sentiment**: One of "positive", "neutral", "negative", or "mixed"
   - **sentiment_score**: Numeric score from -1 (very negative) to +1 (very positive)
   - **confidence**: How confident are you this is a real mention? (0.0 to 1.0)

**Response Text**:
${responseText}

**Output Format**: Return ONLY a valid JSON object with this structure:
{
  "mentions": [
    {
      "brand_name": "Brand Name",
      "mention_type": "explicit",
      "position": 123,
      "context_snippet": "...text before...Brand Name...text after...",
      "sentiment": "positive",
      "sentiment_score": 0.7,
      "confidence": 0.95
    }
  ]
}

If no mentions are found, return: {"mentions": []}`;

    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        temperature: 0.3, // Lower temperature for more consistent extraction
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      // Extract JSON from response
      const content = response.content[0];
      if (content.type !== 'text') {
        throw new Error('Unexpected response type from Claude');
      }

      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.warn('No JSON found in Claude response:', content.text);
        return {
          mentions: [],
          analysis_timestamp: new Date().toISOString(),
          model_used: response.model,
        };
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        mentions: parsed.mentions || [],
        analysis_timestamp: new Date().toISOString(),
        model_used: response.model,
      };
    } catch (error) {
      console.error('Error analyzing brand mentions with Claude:', error);
      return {
        mentions: [],
        analysis_timestamp: new Date().toISOString(),
        model_used: 'claude-3-5-sonnet-20241022',
      };
    }
  }

  /**
   * Enrich mentions with citation information
   */
  private async enrichWithCitations(
    responseId: string,
    mentions: BrandMention[]
  ): Promise<BrandMention[]> {
    // Get all citations for this response
    const { data: citations } = await this.supabase
      .from('citations')
      .select('id, url, title, position')
      .eq('response_id', responseId);

    if (!citations || citations.length === 0) {
      return mentions.map((m) => ({ ...m, was_cited: false }));
    }

    // Match mentions with citations based on proximity
    return mentions.map((mention) => {
      // Find citation within 200 characters of the mention
      const nearbyCitation = citations.find(
        (cite) =>
          Math.abs(cite.position - mention.position_in_response) < 200
      );

      if (nearbyCitation) {
        return {
          ...mention,
          was_cited: true,
          citation_id: nearbyCitation.id,
        };
      }

      return {
        ...mention,
        was_cited: false,
      };
    });
  }

  /**
   * Save extracted mentions to database
   */
  private async saveMentions(
    responseId: string,
    orgId: string,
    mentions: BrandMention[]
  ): Promise<Array<{ id: string; brand_name: string; context_snippet: string }>> {
    if (mentions.length === 0) {
      return [];
    }

    // Get brand IDs from brand names
    const brandNames = mentions.map((m) => m.brand_name);
    const { data: brands } = await this.supabase
      .from('brand_definitions')
      .select('id, brand_name')
      .eq('org_id', orgId)
      .in('brand_name', brandNames);

    const brandMap = new Map(
      brands?.map((b) => [b.brand_name, b.id]) || []
    );

    // Prepare mention records
    const mentionRecords = mentions.map((mention) => ({
      org_id: orgId,
      response_id: responseId,
      brand_id: brandMap.get(mention.brand_name) || null,
      brand_name: mention.brand_name,
      mention_type: mention.mention_type,
      position_in_response: mention.position_in_response,
      context_snippet: mention.context_snippet,
      sentiment: mention.sentiment,
      sentiment_score: mention.sentiment_score,
      confidence_score: mention.confidence_score,
      was_cited: mention.was_cited,
      citation_id: mention.citation_id || null,
    }));

    // Insert into database and return created records
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('brand_mentions')
      .insert(mentionRecords)
      .select('id, brand_name, context_snippet');

    if (error) {
      console.error('Error saving brand mentions:', error);
      throw error;
    }

    console.log(`Saved ${mentions.length} brand mentions for response ${responseId}`);
    return data || [];
  }

  /**
   * Backfill brand mentions for existing responses
   */
  async backfillMentions(orgId: string, limit = 100): Promise<number> {
    // Get recent responses without brand mentions
    const { data: responses } = await this.supabase
      .from('llm_responses')
      .select('id, response_text')
      .eq('org_id', orgId)
      .not('response_text', 'is', null)
      .limit(limit)
      .order('created_at', { ascending: false });

    if (!responses || responses.length === 0) {
      return 0;
    }

    let processedCount = 0;

    for (const response of responses) {
      try {
        // Check if already processed
        const { data: existing } = await this.supabase
          .from('brand_mentions')
          .select('id')
          .eq('response_id', response.id)
          .limit(1);

        if (existing && existing.length > 0) {
          continue; // Already processed
        }

        await this.extractMentions(
          response.id,
          response.response_text,
          orgId
        );
        processedCount++;

        // Rate limit: wait 500ms between requests to avoid Claude API limits
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`Error processing response ${response.id}:`, error);
      }
    }

    return processedCount;
  }

  /**
   * Get brand visibility score
   */
  async getBrandVisibilityScore(
    brandId: string,
    orgId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<BrandVisibilityScore> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc(
      'get_brand_visibility_score',
      {
        p_brand_id: brandId,
        p_org_id: orgId,
        p_start_date: startDate?.toISOString() || undefined,
        p_end_date: endDate?.toISOString() || undefined,
      }
    );

    if (error) {
      console.error('Error getting visibility score:', error);
      throw error;
    }

    return data as BrandVisibilityScore;
  }

  /**
   * Get mention trends over time
   */
  async getMentionTrends(
    brandId: string,
    orgId: string,
    interval: 'day' | 'week' | 'month' = 'day',
    startDate?: Date,
    endDate?: Date
  ) {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc(
      'get_brand_mention_trends',
      {
        p_brand_id: brandId,
        p_org_id: orgId,
        p_interval: interval,
        p_start_date: startDate?.toISOString() || undefined,
        p_end_date: endDate?.toISOString() || undefined,
      }
    );

    if (error) {
      console.error('Error getting mention trends:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get top brands by visibility
   */
  async getTopBrands(
    orgId: string,
    limit = 10,
    startDate?: Date,
    endDate?: Date
  ) {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc(
      'get_top_brands_by_visibility',
      {
        p_org_id: orgId,
        p_limit: limit,
        p_start_date: startDate?.toISOString() || undefined,
        p_end_date: endDate?.toISOString() || undefined,
      }
    );

    if (error) {
      console.error('Error getting top brands:', error);
      throw error;
    }

    return data || [];
  }
}

// =====================================================
// Singleton Instance
// =====================================================

let brandMentionService: BrandMentionService | null = null;

export function getBrandMentionService(): BrandMentionService {
  if (!brandMentionService) {
    brandMentionService = new BrandMentionService();
  }
  return brandMentionService;
}
