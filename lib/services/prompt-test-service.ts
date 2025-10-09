/**
 * Prompt Test Service
 *
 * Manages A/B testing for prompt variations with statistical analysis.
 * Enables systematic prompt optimization through controlled experiments.
 */

import { createClient } from '@/lib/supabase/server';

// =====================================================
// Types
// =====================================================

export interface PromptTest {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  hypothesis?: string;
  status: 'draft' | 'running' | 'completed' | 'paused' | 'failed';
  sample_size: number;
  confidence_level: number;
  created_by?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface PromptTestInput {
  name: string;
  description?: string;
  hypothesis?: string;
  sample_size?: number;
  confidence_level?: number;
}

export interface PromptTestVariant {
  id: string;
  test_id: string;
  variant_name: string;
  prompt_template_id?: string;
  prompt_text: string;
  is_control: boolean;
  total_runs: number;
  successful_runs: number;
  created_at: string;
}

export interface PromptTestVariantInput {
  variant_name: string;
  prompt_template_id?: string;
  prompt_text: string;
  is_control?: boolean;
}

export interface PromptTestResult {
  id: string;
  test_id: string;
  variant_id: string;
  query_id?: string;
  citation_count: number;
  avg_citation_position?: number;
  cost?: number;
  latency_ms?: number;
  quality_score?: number;
  relevance_score?: number;
  success: boolean;
  error_message?: string;
  created_at: string;
}

export interface PromptTestResultInput {
  variant_id: string;
  query_id?: string;
  citation_count: number;
  avg_citation_position?: number;
  cost?: number;
  latency_ms?: number;
  quality_score?: number;
  relevance_score?: number;
  success?: boolean;
  error_message?: string;
}

export interface VariantStats {
  variant_id: string;
  variant_name: string;
  is_control: boolean;
  total_runs: number;
  successful_runs: number;
  avg_citation_count: number;
  avg_citation_position: number;
  avg_quality_score: number;
  avg_relevance_score: number;
  avg_cost: number;
  avg_latency_ms: number;
  success_rate: number;
}

export interface SignificanceResult {
  p_value: number;
  improvement_pct: number;
  control_mean: number;
  test_mean: number;
  control_stddev: number;
  test_stddev: number;
  control_n: number;
  test_n: number;
}

export interface WinnerAnalysis {
  test_id: string;
  winning_variant_id: string;
  winning_variant_name: string;
  confidence_score: number;
  improvement_pct: number;
  primary_metric: string;
  is_statistically_significant: boolean;
  analysis: {
    metrics: Record<string, SignificanceResult>;
    recommendation: string;
    summary: string;
  };
}

// =====================================================
// Prompt Test Service
// =====================================================

export class PromptTestService {
  private supabase: Awaited<ReturnType<typeof createClient>>;

  constructor() {
    // Lazy initialization for async createClient()
    this.supabase = null as any;
  }

  private async getSupabase() {
    if (!this.supabase) {
      this.supabase = await createClient();
    }
    return this.supabase;
  }

  /**
   * Create a new A/B test
   */
  async createTest(
    input: PromptTestInput,
    orgId: string,
    userId: string
  ): Promise<PromptTest> {
    const supabase = await this.getSupabase();

    const { data, error } = await supabase
      .from('prompt_tests')
      .insert({
        org_id: orgId,
        name: input.name,
        description: input.description,
        hypothesis: input.hypothesis,
        sample_size: input.sample_size || 100,
        confidence_level: input.confidence_level || 0.95,
        created_by: userId,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating test:', error);
      throw error;
    }

    return data as PromptTest;
  }

  /**
   * Get a test by ID
   */
  async getTest(testId: string, orgId: string): Promise<PromptTest | null> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('prompt_tests')
      .select('*')
      .eq('id', testId)
      .eq('org_id', orgId)
      .single();

    if (error) {
      console.error('Error fetching test:', error);
      return null;
    }

    return data as PromptTest;
  }

  /**
   * List tests for an organization
   */
  async listTests(
    orgId: string,
    options?: {
      status?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<PromptTest[]> {
    const supabase = await this.getSupabase();
    let query = supabase
      .from('prompt_tests')
      .select('*')
      .eq('org_id', orgId);

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    query = query.order('created_at', { ascending: false });

    if (options?.limit) {
      query = query.range(
        options.offset || 0,
        (options.offset || 0) + options.limit - 1
      );
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error listing tests:', error);
      throw error;
    }

    return (data || []) as PromptTest[];
  }

  /**
   * Update a test
   */
  async updateTest(
    testId: string,
    updates: Partial<PromptTestInput>,
    orgId: string,
    userId: string
  ): Promise<PromptTest> {
    const supabase = await this.getSupabase();

    const { data, error } = await supabase
      .from('prompt_tests')
      .update(updates)
      .eq('id', testId)
      .eq('org_id', orgId)
      .eq('created_by', userId)
      .select()
      .single();

    if (error) {
      console.error('Error updating test:', error);
      throw error;
    }

    return data as PromptTest;
  }

  /**
   * Delete a test
   */
  async deleteTest(
    testId: string,
    orgId: string,
    userId: string
  ): Promise<void> {
    const supabase = await this.getSupabase();
    const { error } = await supabase
      .from('prompt_tests')
      .delete()
      .eq('id', testId)
      .eq('org_id', orgId)
      .eq('created_by', userId);

    if (error) {
      console.error('Error deleting test:', error);
      throw error;
    }
  }

  /**
   * Add a variant to a test
   */
  async addVariant(
    testId: string,
    input: PromptTestVariantInput,
    orgId: string
  ): Promise<PromptTestVariant> {
    const supabase = await this.getSupabase();

    // Verify test belongs to org
    const test = await this.getTest(testId, orgId);
    if (!test) {
      throw new Error('Test not found');
    }

    const { data, error } = await supabase
      .from('prompt_test_variants')
      .insert({
        test_id: testId,
        variant_name: input.variant_name,
        prompt_template_id: input.prompt_template_id,
        prompt_text: input.prompt_text,
        is_control: input.is_control || false,
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding variant:', error);
      throw error;
    }

    return data as PromptTestVariant;
  }

  /**
   * Get all variants for a test
   */
  async getVariants(testId: string, orgId: string): Promise<PromptTestVariant[]> {
    const supabase = await this.getSupabase();

    // Verify test belongs to org
    const test = await this.getTest(testId, orgId);
    if (!test) {
      throw new Error('Test not found');
    }

    const { data, error } = await supabase
      .from('prompt_test_variants')
      .select('*')
      .eq('test_id', testId)
      .order('is_control', { ascending: false })
      .order('variant_name');

    if (error) {
      console.error('Error fetching variants:', error);
      throw error;
    }

    return (data || []) as PromptTestVariant[];
  }

  /**
   * Start a test run
   */
  async startTest(testId: string, orgId: string, userId: string): Promise<void> {
    const supabase = await this.getSupabase();

    // Verify test belongs to user
    const test = await this.getTest(testId, orgId);
    if (!test || test.created_by !== userId) {
      throw new Error('Unauthorized or test not found');
    }

    if (test.status !== 'draft' && test.status !== 'paused') {
      throw new Error('Test must be in draft or paused state to start');
    }

    const { error } = await supabase.rpc('start_prompt_test', {
      p_test_id: testId,
    });

    if (error) {
      console.error('Error starting test:', error);
      throw error;
    }
  }

  /**
   * Pause a test run
   */
  async pauseTest(testId: string, orgId: string, userId: string): Promise<void> {
    const supabase = await this.getSupabase();

    const test = await this.getTest(testId, orgId);
    if (!test || test.created_by !== userId) {
      throw new Error('Unauthorized or test not found');
    }

    const { error } = await supabase.rpc('pause_prompt_test', {
      p_test_id: testId,
    });

    if (error) {
      console.error('Error pausing test:', error);
      throw error;
    }
  }

  /**
   * Complete a test run
   */
  async completeTest(testId: string, orgId: string, userId: string): Promise<void> {
    const supabase = await this.getSupabase();

    const test = await this.getTest(testId, orgId);
    if (!test || test.created_by !== userId) {
      throw new Error('Unauthorized or test not found');
    }

    const { error } = await supabase.rpc('complete_prompt_test', {
      p_test_id: testId,
    });

    if (error) {
      console.error('Error completing test:', error);
      throw error;
    }
  }

  /**
   * Record a test result
   */
  async recordResult(
    testId: string,
    input: PromptTestResultInput,
    orgId: string
  ): Promise<string> {
    const supabase = await this.getSupabase();

    // Verify test belongs to org
    const test = await this.getTest(testId, orgId);
    if (!test) {
      throw new Error('Test not found');
    }

    const { data, error } = await supabase.rpc('record_test_result', {
      p_test_id: testId,
      p_variant_id: input.variant_id,
      p_query_id: input.query_id || null,
      p_citation_count: input.citation_count,
      p_avg_citation_position: input.avg_citation_position || null,
      p_cost: input.cost || null,
      p_latency_ms: input.latency_ms || null,
      p_quality_score: input.quality_score || null,
      p_relevance_score: input.relevance_score || null,
      p_success: input.success !== false,
      p_error_message: input.error_message || null,
    });

    if (error) {
      console.error('Error recording result:', error);
      throw error;
    }

    return data as string;
  }

  /**
   * Get variant statistics
   */
  async getVariantStats(testId: string, orgId: string): Promise<VariantStats[]> {
    const supabase = await this.getSupabase();

    // Verify test belongs to org
    const test = await this.getTest(testId, orgId);
    if (!test) {
      throw new Error('Test not found');
    }

    const { data, error } = await supabase.rpc('get_test_variant_stats', {
      p_test_id: testId,
    });

    if (error) {
      console.error('Error fetching variant stats:', error);
      throw error;
    }

    return (data || []) as VariantStats[];
  }

  /**
   * Calculate statistical significance between control and variant
   */
  async calculateSignificance(
    testId: string,
    controlVariantId: string,
    testVariantId: string,
    metric: string,
    orgId: string
  ): Promise<SignificanceResult> {
    const supabase = await this.getSupabase();

    // Verify test belongs to org
    const test = await this.getTest(testId, orgId);
    if (!test) {
      throw new Error('Test not found');
    }

    const { data, error } = await supabase.rpc('calculate_significance', {
      p_test_id: testId,
      p_control_variant_id: controlVariantId,
      p_test_variant_id: testVariantId,
      p_metric: metric,
    });

    if (error) {
      console.error('Error calculating significance:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      throw new Error('No data returned from significance calculation');
    }

    return data[0] as SignificanceResult;
  }

  /**
   * Analyze test and determine winner
   */
  async analyzeWinner(
    testId: string,
    orgId: string,
    userId: string
  ): Promise<WinnerAnalysis> {
    const supabase = await this.getSupabase();

    // Verify test belongs to user
    const test = await this.getTest(testId, orgId);
    if (!test || test.created_by !== userId) {
      throw new Error('Unauthorized or test not found');
    }

    // Get variant stats
    const stats = await this.getVariantStats(testId, orgId);

    if (stats.length < 2) {
      throw new Error('Test must have at least 2 variants');
    }

    // Find control variant
    const control = stats.find((s) => s.is_control);
    if (!control) {
      throw new Error('Test must have a control variant');
    }

    // Calculate significance for each metric across all variants
    const metrics = ['citation_count', 'quality_score', 'relevance_score'];
    const significanceResults: Record<string, SignificanceResult> = {};

    let bestVariant = control;
    let bestImprovement = 0;
    let primaryMetric = 'citation_count';

    for (const variant of stats) {
      if (variant.variant_id === control.variant_id) continue;

      for (const metric of metrics) {
        const key = `${variant.variant_name}_${metric}`;
        try {
          const sig = await this.calculateSignificance(
            testId,
            control.variant_id,
            variant.variant_id,
            metric,
            orgId
          );
          significanceResults[key] = sig;

          // Track best performing variant
          if (Math.abs(sig.improvement_pct) > Math.abs(bestImprovement)) {
            bestVariant = variant;
            bestImprovement = sig.improvement_pct;
            primaryMetric = metric;
          }
        } catch (error) {
          console.error(`Error calculating significance for ${key}:`, error);
        }
      }
    }

    // Determine if winner is statistically significant
    const winnerKey = `${bestVariant.variant_name}_${primaryMetric}`;
    const winnerSig = significanceResults[winnerKey];
    const isSignificant = winnerSig ? winnerSig.p_value < 0.05 : false;

    // Generate recommendation
    const recommendation = this.generateRecommendation(
      bestVariant,
      control,
      bestImprovement,
      primaryMetric,
      isSignificant
    );

    const summary = `${bestVariant.variant_name} ${
      bestImprovement > 0 ? 'outperformed' : 'underperformed'
    } the control by ${Math.abs(bestImprovement).toFixed(1)}% on ${primaryMetric}${
      isSignificant ? ' (statistically significant)' : ' (not statistically significant)'
    }`;

    // Store winner analysis
    await supabase
      .from('prompt_test_winners')
      .upsert({
        test_id: testId,
        winning_variant_id: bestVariant.variant_id,
        confidence_score: winnerSig?.p_value || 1.0,
        improvement_pct: bestImprovement,
        primary_metric: primaryMetric,
        analysis: {
          metrics: significanceResults,
          recommendation,
          summary,
        },
      });

    return {
      test_id: testId,
      winning_variant_id: bestVariant.variant_id,
      winning_variant_name: bestVariant.variant_name,
      confidence_score: winnerSig?.p_value || 1.0,
      improvement_pct: bestImprovement,
      primary_metric: primaryMetric,
      is_statistically_significant: isSignificant,
      analysis: {
        metrics: significanceResults,
        recommendation,
        summary,
      },
    };
  }

  /**
   * Generate recommendation based on test results
   */
  private generateRecommendation(
    winner: VariantStats,
    _control: VariantStats,
    improvement: number,
    metric: string,
    isSignificant: boolean
  ): string {
    if (!isSignificant) {
      return 'No statistically significant difference found. Consider running the test longer or with a larger sample size.';
    }

    if (improvement > 0) {
      return `Deploy ${winner.variant_name} as it shows ${improvement.toFixed(
        1
      )}% improvement over control on ${metric}. This is statistically significant.`;
    } else {
      return `Keep the control variant. ${winner.variant_name} underperformed by ${Math.abs(
        improvement
      ).toFixed(1)}% on ${metric}.`;
    }
  }

  /**
   * Get winner analysis for a test
   */
  async getWinnerAnalysis(
    testId: string
  ): Promise<WinnerAnalysis | null> {
    const supabase = await this.getSupabase();

    const { data, error } = await supabase
      .from('prompt_test_winners')
      .select('*')
      .eq('test_id', testId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows returned
        return null;
      }
      console.error('Error fetching winner analysis:', error);
      throw error;
    }

    // Get variant name
    const { data: variantData } = await supabase
      .from('prompt_test_variants')
      .select('variant_name')
      .eq('id', data.winning_variant_id)
      .single();

    return {
      test_id: data.test_id,
      winning_variant_id: data.winning_variant_id,
      winning_variant_name: variantData?.variant_name || 'Unknown',
      confidence_score: data.confidence_score,
      improvement_pct: data.improvement_pct,
      primary_metric: data.primary_metric,
      is_statistically_significant: data.confidence_score < 0.05,
      analysis: data.analysis,
    };
  }
}

// =====================================================
// Singleton Instance
// =====================================================

let promptTestService: PromptTestService | null = null;

export function getPromptTestService(): PromptTestService {
  if (!promptTestService) {
    promptTestService = new PromptTestService();
  }
  return promptTestService;
}
