/**
 * Narrative Service
 *
 * Extracts and analyzes narrative themes from brand mentions using Claude AI.
 * Tracks narrative trends, sentiment shifts, and competitive positioning.
 */

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';

// =====================================================
// Types
// =====================================================

export type NarrativeTheme =
  | 'pricing'
  | 'features'
  | 'support'
  | 'reliability'
  | 'performance'
  | 'security'
  | 'ease_of_use'
  | 'integration'
  | 'documentation'
  | 'community'
  | 'innovation'
  | 'value'
  | 'other';

export type NarrativeSentiment = 'positive' | 'neutral' | 'negative' | 'mixed';
export type NarrativeStrength = 'strong' | 'moderate' | 'weak';

export interface ExtractedNarrative {
  theme: NarrativeTheme;
  narrative_text: string;
  sentiment: NarrativeSentiment;
  sentiment_score: number; // -1 to 1
  strength: NarrativeStrength;
  strength_score: number; // 0 to 1
  extracted_quote: string;
  confidence_score: number; // 0 to 1
}

export interface Narrative {
  id: string;
  org_id: string;
  brand_id: string;
  theme: NarrativeTheme;
  narrative_text: string;
  sentiment: NarrativeSentiment;
  sentiment_score: number;
  strength: NarrativeStrength;
  strength_score: number;
  is_trending: boolean;
  occurrence_count: number;
  first_seen_at: string;
  last_seen_at: string;
}

export interface NarrativeInstance {
  id: string;
  narrative_id: string;
  mention_id?: string;
  response_id: string;
  query_id?: string;
  context_snippet: string;
  extracted_quote?: string;
  confidence_score: number;
  extracted_at: string;
}

// =====================================================
// Narrative Service
// =====================================================

export class NarrativeService {
  private anthropic: Anthropic;
  private supabase: Awaited<ReturnType<typeof createClient>>;

  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
    // Supabase client will be initialized lazily
    this.supabase = null as any;
  }

  private async getSupabase() {
    if (!this.supabase) {
      this.supabase = await createClient();
    }
    return this.supabase;
  }

  /**
   * Extract narratives from a brand mention
   */
  async extractNarratives(
    mentionId: string,
    brandName: string,
    contextText: string,
    orgId: string
  ): Promise<ExtractedNarrative[]> {
    const analysis = await this.analyzeNarratives(brandName, contextText);

    if (analysis.narratives.length > 0) {
      // Get mention details
      const supabase = await this.getSupabase();
      const { data: mention } = await supabase
        .from('brand_mentions')
        .select('brand_id, response_id')
        .eq('id', mentionId)
        .single();

      if (mention) {
        await this.saveNarratives(
          mention.brand_id,
          mention.response_id,
          mentionId,
          analysis.narratives,
          orgId
        );
      }
    }

    return analysis.narratives;
  }

  /**
   * Extract narratives from a response (without specific mention)
   */
  async extractNarrativesFromResponse(
    responseId: string,
    responseText: string,
    brandId: string,
    brandName: string,
    orgId: string
  ): Promise<ExtractedNarrative[]> {
    const analysis = await this.analyzeNarratives(brandName, responseText);

    if (analysis.narratives.length > 0) {
      await this.saveNarratives(
        brandId,
        responseId,
        undefined,
        analysis.narratives,
        orgId
      );
    }

    return analysis.narratives;
  }

  /**
   * Use Claude to analyze narratives in text
   */
  private async analyzeNarratives(
    brandName: string,
    text: string
  ): Promise<{ narratives: ExtractedNarrative[] }> {
    const prompt = `You are analyzing text about the brand "${brandName}" to extract narrative themes.

**Task**: Identify all narrative themes mentioned about this brand. A narrative is a recurring idea or storyline about the brand's characteristics.

**Narrative Themes to Look For**:
1. **pricing** - Cost, value for money, pricing model, affordability
2. **features** - Product capabilities, functionality, feature set
3. **support** - Customer service, technical support, responsiveness
4. **reliability** - Uptime, stability, dependability, consistency
5. **performance** - Speed, efficiency, scalability, resource usage
6. **security** - Data protection, privacy, compliance, safety
7. **ease_of_use** - User experience, learning curve, simplicity
8. **integration** - Compatibility, APIs, third-party connections
9. **documentation** - Guides, tutorials, API docs, examples
10. **community** - User base, ecosystem, open source contributions
11. **innovation** - Cutting-edge features, R&D, market leadership
12. **value** - Overall worth, ROI, business impact
13. **other** - Any other significant theme

**For Each Narrative Found, Extract**:
- **theme**: Which category (from list above)
- **narrative_text**: A concise summary of the narrative (max 150 chars)
- **sentiment**: "positive", "neutral", "negative", or "mixed"
- **sentiment_score**: -1 (very negative) to +1 (very positive)
- **strength**: "strong" (definitive claim), "moderate" (suggestive), or "weak" (brief mention)
- **strength_score**: 0 to 1 (how emphasized is this narrative?)
- **extracted_quote**: The actual quote from the text
- **confidence**: 0 to 1 (how confident are you this is a real narrative?)

**Text to Analyze**:
${text}

**Output Format**: Return ONLY valid JSON:
{
  "narratives": [
    {
      "theme": "pricing",
      "narrative_text": "Expensive but worth it for enterprise features",
      "sentiment": "mixed",
      "sentiment_score": 0.3,
      "strength": "moderate",
      "strength_score": 0.6,
      "extracted_quote": "While ${brandName} is pricier than alternatives, the enterprise features justify the cost",
      "confidence": 0.9
    }
  ]
}

If no narratives found, return: {"narratives": []}`;

    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        temperature: 0.3,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      const content = response.content[0];
      if (content.type !== 'text') {
        return { narratives: [] };
      }

      const jsonMatch = content.text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.warn('No JSON found in narrative analysis response');
        return { narratives: [] };
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return { narratives: parsed.narratives || [] };
    } catch (error) {
      console.error('Error analyzing narratives with Claude:', error);
      return { narratives: [] };
    }
  }

  /**
   * Save narratives to database (deduplicating similar narratives)
   */
  private async saveNarratives(
    brandId: string,
    responseId: string,
    mentionId: string | undefined,
    narratives: ExtractedNarrative[],
    orgId: string
  ): Promise<void> {
    const supabase = await this.getSupabase();

    for (const narrative of narratives) {
      // Find or create narrative record
      const { data: existing } = await supabase
        .from('narratives')
        .select('id, occurrence_count')
        .eq('brand_id', brandId)
        .eq('org_id', orgId)
        .eq('theme', narrative.theme)
        .ilike('narrative_text', `%${narrative.narrative_text.substring(0, 50)}%`)
        .limit(1)
        .single();

      let narrativeId: string;

      if (existing) {
        // Update existing narrative
        const { data: updated } = await supabase
          .from('narratives')
          .update({
            occurrence_count: existing.occurrence_count + 1,
            last_seen_at: new Date().toISOString(),
            sentiment_score: narrative.sentiment_score, // Update to latest
            strength_score: narrative.strength_score,
          })
          .eq('id', existing.id)
          .select()
          .single();

        narrativeId = updated!.id;
      } else {
        // Create new narrative
        const { data: created } = await supabase
          .from('narratives')
          .insert({
            org_id: orgId,
            brand_id: brandId,
            theme: narrative.theme,
            narrative_text: narrative.narrative_text,
            sentiment: narrative.sentiment,
            sentiment_score: narrative.sentiment_score,
            strength: narrative.strength,
            strength_score: narrative.strength_score,
            occurrence_count: 1,
          })
          .select()
          .single();

        narrativeId = created!.id;
      }

      // Get query_id from response
      const { data: response } = await supabase
        .from('llm_responses')
        .select('query_id')
        .eq('id', responseId)
        .single();

      // Create narrative instance
      await supabase
        .from('narrative_instances')
        .insert({
          org_id: orgId,
          narrative_id: narrativeId,
          mention_id: mentionId,
          response_id: responseId,
          query_id: response?.query_id,
          context_snippet: narrative.extracted_quote.substring(0, 500),
          extracted_quote: narrative.extracted_quote,
          confidence_score: narrative.confidence_score,
        });
    }

    console.log(`Saved ${narratives.length} narratives for brand ${brandId}`);
  }

  /**
   * Get narrative theme distribution
   */
  async getThemeDistribution(
    brandId: string,
    orgId: string,
    startDate?: Date,
    endDate?: Date
  ) {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc(
      'get_narrative_theme_distribution',
      {
        p_brand_id: brandId,
        p_org_id: orgId,
        p_start_date: startDate?.toISOString() || undefined,
        p_end_date: endDate?.toISOString() || undefined,
      }
    );

    if (error) {
      console.error('Error getting theme distribution:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get trending narratives
   */
  async getTrendingNarratives(
    orgId: string,
    brandId?: string,
    limit = 10,
    lookbackDays = 7
  ) {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_trending_narratives', {
      p_org_id: orgId,
      p_brand_id: brandId || null,
      p_limit: limit,
      p_lookback_days: lookbackDays,
    });

    if (error) {
      console.error('Error getting trending narratives:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get narrative timeline
   */
  async getNarrativeTimeline(narrativeId: string, orgId: string) {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_narrative_timeline', {
      p_narrative_id: narrativeId,
      p_org_id: orgId,
    });

    if (error) {
      console.error('Error getting narrative timeline:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Compare brand narratives
   */
  async compareBrandNarratives(
    brandIds: string[],
    orgId: string,
    theme?: NarrativeTheme,
    startDate?: Date,
    endDate?: Date
  ) {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('compare_brand_narratives', {
      p_brand_ids: brandIds,
      p_org_id: orgId,
      p_theme: theme || null,
      p_start_date: startDate?.toISOString() || undefined,
      p_end_date: endDate?.toISOString() || undefined,
    });

    if (error) {
      console.error('Error comparing brand narratives:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Detect narrative shifts
   */
  async detectNarrativeShifts(
    brandId: string,
    orgId: string,
    lookbackDays = 30,
    threshold = 0.3
  ) {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('detect_narrative_shifts', {
      p_brand_id: brandId,
      p_org_id: orgId,
      p_lookback_days: lookbackDays,
      p_threshold: threshold,
    });

    if (error) {
      console.error('Error detecting narrative shifts:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Update trending status for narratives
   */
  async updateTrendingStatus(orgId: string, lookbackDays = 7): Promise<void> {
    const supabase = await this.getSupabase();

    // Get trending narratives
    const trending = await this.getTrendingNarratives(
      orgId,
      undefined,
      100,
      lookbackDays
    );

    const trendingIds = trending.map((n: any) => n.narrative_id);

    // Mark all as not trending first
    await supabase
      .from('narratives')
      .update({ is_trending: false })
      .eq('org_id', orgId);

    // Mark trending ones
    if (trendingIds.length > 0) {
      await supabase
        .from('narratives')
        .update({ is_trending: true })
        .in('id', trendingIds);
    }

    console.log(`Updated trending status for ${trendingIds.length} narratives`);
  }

  /**
   * Backfill narratives for existing brand mentions
   */
  async backfillNarratives(orgId: string, limit = 100): Promise<number> {
    const supabase = await this.getSupabase();

    // Get recent mentions without narratives
    const { data: mentions } = await supabase
      .from('brand_mentions')
      .select('id, brand_id, brand_name, context_snippet, response_id')
      .eq('org_id', orgId)
      .limit(limit)
      .order('extracted_at', { ascending: false });

    if (!mentions || mentions.length === 0) {
      return 0;
    }

    let processedCount = 0;

    for (const mention of mentions) {
      try {
        // Check if already processed
        const { data: existing } = await supabase
          .from('narrative_instances')
          .select('id')
          .eq('mention_id', mention.id)
          .limit(1);

        if (existing && existing.length > 0) {
          continue; // Already processed
        }

        await this.extractNarratives(
          mention.id,
          mention.brand_name,
          mention.context_snippet,
          orgId
        );
        processedCount++;

        // Rate limit
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`Error processing mention ${mention.id}:`, error);
      }
    }

    return processedCount;
  }
}

// =====================================================
// Singleton Instance
// =====================================================

let narrativeService: NarrativeService | null = null;

export function getNarrativeService(): NarrativeService {
  if (!narrativeService) {
    narrativeService = new NarrativeService();
  }
  return narrativeService;
}
