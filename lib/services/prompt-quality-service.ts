/**
 * Prompt Quality Service
 *
 * AI-powered prompt quality assessment using Claude API.
 * Evaluates clarity, specificity, citation potential, and actionability.
 */

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';

// =====================================================
// Types
// =====================================================

export interface QualityAssessment {
  id: string;
  org_id: string;
  prompt_text: string;
  prompt_template_id?: string;
  overall_score: number;
  clarity_score: number;
  specificity_score: number;
  citation_potential_score: number;
  actionability_score: number;
  suggestions: string[];
  strengths: string[];
  weaknesses: string[];
  estimated_cost: number;
  estimated_tokens: number;
  assessed_by?: string;
  assessed_at: string;
  created_at: string;
}

export interface AssessmentInput {
  prompt_text: string;
  prompt_template_id?: string;
}

export interface QualitySummary {
  total_assessments: number;
  avg_overall_score: number;
  avg_clarity_score: number;
  avg_specificity_score: number;
  avg_citation_potential_score: number;
  high_quality_count: number;
  low_quality_count: number;
}

// =====================================================
// Prompt Quality Service
// =====================================================

export class PromptQualityService {
  private supabase: Awaited<ReturnType<typeof createClient>>;
  private anthropic: Anthropic;

  constructor() {
    // Lazy initialization
    this.supabase = null as any;
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY || '',
    });
  }

  private async getSupabase() {
    if (!this.supabase) {
      this.supabase = await createClient();
    }
    return this.supabase;
  }

  /**
   * Assess prompt quality using Claude API
   */
  async assessPrompt(
    input: AssessmentInput,
    orgId: string,
    userId?: string
  ): Promise<QualityAssessment> {
    // Call Claude API for assessment
    const assessmentPrompt = `You are an expert in prompt engineering for AI systems. Analyze the following prompt and provide a detailed quality assessment.

Prompt to assess:
"""
${input.prompt_text}
"""

Evaluate the prompt on these dimensions (score 0-100 for each):

1. **Clarity**: How clear and unambiguous is the prompt?
2. **Specificity**: How specific and detailed are the instructions?
3. **Citation Potential**: How likely is this prompt to generate responses with citations?
4. **Actionability**: How actionable and practical is the prompt?

Provide your assessment in this exact JSON format:
{
  "clarity_score": <number>,
  "specificity_score": <number>,
  "citation_potential_score": <number>,
  "actionability_score": <number>,
  "strengths": ["strength 1", "strength 2", ...],
  "weaknesses": ["weakness 1", "weakness 2", ...],
  "suggestions": ["suggestion 1", "suggestion 2", ...]
}

Be specific and actionable in your feedback.`;

    const response = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1500,
      messages: [
        {
          role: 'user',
          content: assessmentPrompt,
        },
      ],
    });

    // Parse response
    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse assessment from Claude response');
    }

    const assessment = JSON.parse(jsonMatch[0]);

    // Calculate overall score (weighted average)
    const overallScore = (
      assessment.clarity_score * 0.25 +
      assessment.specificity_score * 0.25 +
      assessment.citation_potential_score * 0.3 +
      assessment.actionability_score * 0.2
    );

    // Estimate cost (input + output tokens)
    const inputTokens = Math.ceil(assessmentPrompt.length / 4);
    const outputTokens = Math.ceil(content.text.length / 4);
    const totalTokens = inputTokens + outputTokens;
    const estimatedCost = (inputTokens * 0.000003) + (outputTokens * 0.000015); // Claude 3.5 Sonnet pricing

    // Store in database
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('prompt_quality_assessments')
      .insert({
        org_id: orgId,
        prompt_text: input.prompt_text,
        prompt_template_id: input.prompt_template_id,
        overall_score: overallScore,
        clarity_score: assessment.clarity_score,
        specificity_score: assessment.specificity_score,
        citation_potential_score: assessment.citation_potential_score,
        actionability_score: assessment.actionability_score,
        suggestions: assessment.suggestions,
        strengths: assessment.strengths,
        weaknesses: assessment.weaknesses,
        estimated_cost: estimatedCost,
        estimated_tokens: totalTokens,
        assessed_by: userId,
      })
      .select()
      .single();

    if (error) {
      console.error('Error storing assessment:', error);
      throw error;
    }

    return data as QualityAssessment;
  }

  /**
   * Get assessment by ID
   */
  async getAssessment(
    assessmentId: string,
    orgId: string
  ): Promise<QualityAssessment | null> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('prompt_quality_assessments')
      .select('*')
      .eq('id', assessmentId)
      .eq('org_id', orgId)
      .single();

    if (error) {
      console.error('Error fetching assessment:', error);
      return null;
    }

    return data as QualityAssessment;
  }

  /**
   * List assessments for an organization
   */
  async listAssessments(
    orgId: string,
    options?: {
      prompt_template_id?: string;
      min_score?: number;
      limit?: number;
      offset?: number;
    }
  ): Promise<QualityAssessment[]> {
    const supabase = await this.getSupabase();
    let query = supabase
      .from('prompt_quality_assessments')
      .select('*')
      .eq('org_id', orgId);

    if (options?.prompt_template_id) {
      query = query.eq('prompt_template_id', options.prompt_template_id);
    }

    if (options?.min_score !== undefined) {
      query = query.gte('overall_score', options.min_score);
    }

    query = query.order('assessed_at', { ascending: false });

    if (options?.limit) {
      query = query.range(
        options.offset || 0,
        (options.offset || 0) + options.limit - 1
      );
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error listing assessments:', error);
      throw error;
    }

    return (data || []) as QualityAssessment[];
  }

  /**
   * Get quality summary statistics
   */
  async getQualitySummary(
    orgId: string,
    days = 30
  ): Promise<QualitySummary> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_quality_summary', {
      p_org_id: orgId,
      p_days: days,
    });

    if (error) {
      console.error('Error fetching quality summary:', error);
      throw error;
    }

    if (!data || data.length === 0) {
      return {
        total_assessments: 0,
        avg_overall_score: 0,
        avg_clarity_score: 0,
        avg_specificity_score: 0,
        avg_citation_potential_score: 0,
        high_quality_count: 0,
        low_quality_count: 0,
      };
    }

    return data[0] as QualitySummary;
  }

  /**
   * Get improvement suggestions for a prompt
   */
  async suggestImprovements(
    promptText: string
  ): Promise<string[]> {
    const improvementPrompt = `You are an expert in prompt engineering. Suggest specific, actionable improvements for this prompt:

"""
${promptText}
"""

Provide 3-5 concrete suggestions to improve this prompt. Format as a JSON array of strings.
Focus on clarity, specificity, and effectiveness.`;

    const response = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 800,
      messages: [
        {
          role: 'user',
          content: improvementPrompt,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const jsonMatch = content.text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Could not parse suggestions from Claude response');
    }

    return JSON.parse(jsonMatch[0]);
  }

  /**
   * Compare two prompts
   */
  async comparePrompts(
    prompt1: string,
    prompt2: string,
    orgId: string,
    userId?: string
  ): Promise<{
    prompt1_assessment: QualityAssessment;
    prompt2_assessment: QualityAssessment;
    comparison: string;
  }> {
    // Assess both prompts
    const [assessment1, assessment2] = await Promise.all([
      this.assessPrompt({ prompt_text: prompt1 }, orgId, userId),
      this.assessPrompt({ prompt_text: prompt2 }, orgId, userId),
    ]);

    // Generate comparison
    const comparisonPrompt = `Compare these two prompts and explain which is better and why:

Prompt 1:
"""
${prompt1}
"""

Prompt 2:
"""
${prompt2}
"""

Provide a brief comparison (2-3 sentences) explaining which prompt is more effective and why.`;

    const response = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: comparisonPrompt,
        },
      ],
    });

    const content = response.content[0];
    const comparison = content.type === 'text' ? content.text : '';

    return {
      prompt1_assessment: assessment1,
      prompt2_assessment: assessment2,
      comparison,
    };
  }
}

// =====================================================
// Singleton Instance
// =====================================================

let promptQualityService: PromptQualityService | null = null;

export function getPromptQualityService(): PromptQualityService {
  if (!promptQualityService) {
    promptQualityService = new PromptQualityService();
  }
  return promptQualityService;
}
