/**
 * Content Generation Types
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * Types for AI-powered content generation using Claude and GPT-4.
 */

import type { ContentBrief } from './content-brief';

// =====================================================
// Core Types
// =====================================================

export type LLMModel = 'claude-sonnet-4-5' | 'claude-sonnet-3-5' | 'gpt-4' | 'gpt-4-turbo';

export type ContentGenerationStatus = 'draft' | 'reviewed' | 'approved' | 'published';

/**
 * Structured prompt for LLM content generation
 */
export interface ContentPrompt {
  targetQuery: string;
  wordCount: { min: number; max: number };
  format: string; // 'article', 'guide', 'faq', etc.
  keyTopics: string[];
  aeoOptimization: {
    structuredData: string[];
    entities: string[];
    citations: string[];
    answerQuality: {
      directAnswer: string;
      depth: string;
      examples: boolean;
      visualsRecommended: boolean;
    };
  };
  clientContext: {
    domain: string;
    productService?: string;
    brandVoice?: string;
  };
  competitiveIntel?: {
    competitors: string[];
    leaderDomain: string;
    leaderStrategy?: {
      wordCount?: number;
      format?: string;
      topics?: string[];
    };
  };
}

/**
 * AEO Readiness Estimate for generated content
 */
export interface AEOReadinessEstimate {
  visibility: number; // 0-100
  contentReadiness: number; // 0-100
  dataQuality: number; // 0-100
  aiOptimization: number; // 0-100
  overall: number; // Weighted average
  confidence: 'low' | 'medium' | 'high'; // Confidence in estimate
}

/**
 * Content generation record
 */
export interface ContentGeneration {
  id: string;
  contentBriefId: string;
  organizationId: string;

  // Generation Details
  model: LLMModel;
  prompt: ContentPrompt;
  contentDraft: string; // Markdown format
  wordCount: number;

  // Quality Metrics
  qualityScore?: number; // Manual review score (0-100)
  aeoReadinessEstimate?: AEOReadinessEstimate;

  // Cost Tracking
  tokensUsed: number;
  costUsd: number;
  generationTimeMs: number;

  // Status
  status: ContentGenerationStatus;

  // Error Tracking
  errorMessage?: string;
  retryCount: number;

  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy?: string;
}

// =====================================================
// Input Types
// =====================================================

/**
 * Input for generating content from a brief
 */
export interface GenerateContentInput {
  briefId: string;
  organizationId: string;
  model?: LLMModel; // Default: 'claude-sonnet-4-5'
  customInstructions?: string; // Optional additional instructions
}

/**
 * Input for regenerating a specific section
 */
export interface RegenerateContentInput {
  generationId: string;
  section: string; // Markdown heading or paragraph identifier
  instructions?: string; // How to modify the section
}

/**
 * Input for bulk content generation
 */
export interface BulkGenerateContentInput {
  briefIds: string[];
  organizationId: string;
  model?: LLMModel; // Default: 'claude-sonnet-4-5'
  maxConcurrent?: number; // Default: 1 (sequential to respect rate limits)
}

// =====================================================
// LLM Client Types
// =====================================================

/**
 * LLM API request
 */
export interface LLMContentRequest {
  model: LLMModel;
  prompt: ContentPrompt;
  temperature?: number; // Default: 0.7
  maxTokens?: number; // Default: 4000
}

/**
 * LLM API response
 */
export interface LLMContentResponse {
  content: string; // Generated content (Markdown)
  tokensUsed: number;
  model: LLMModel;
  finishReason: 'stop' | 'length' | 'error';
  generationTimeMs: number;
}

/**
 * LLM API error
 */
export interface LLMContentError {
  code: 'rate_limit' | 'timeout' | 'invalid_request' | 'model_error' | 'network_error';
  message: string;
  retryable: boolean;
  retryAfterMs?: number;
}

// =====================================================
// Cost Tracking
// =====================================================

/**
 * Token pricing by model (per 1M tokens)
 */
export const TOKEN_PRICING: Record<LLMModel, { input: number; output: number }> = {
  'claude-sonnet-4-5': { input: 3.0, output: 15.0 }, // $3/$15 per 1M tokens
  'claude-sonnet-3-5': { input: 3.0, output: 15.0 },
  'gpt-4': { input: 30.0, output: 60.0 }, // $30/$60 per 1M tokens
  'gpt-4-turbo': { input: 10.0, output: 30.0 }, // $10/$30 per 1M tokens
};

/**
 * Calculate cost from token usage
 */
export function calculateCost(model: LLMModel, inputTokens: number, outputTokens: number): number {
  const pricing = TOKEN_PRICING[model];
  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;
  return inputCost + outputCost;
}

/**
 * Estimate tokens from prompt (rough approximation)
 */
export function estimatePromptTokens(prompt: ContentPrompt): number {
  // Rough estimate: ~4 characters per token
  const text = JSON.stringify(prompt);
  return Math.ceil(text.length / 4);
}

/**
 * Estimate output tokens from word count
 */
export function estimateOutputTokens(wordCount: number): number {
  // Rough estimate: ~1.3 tokens per word
  return Math.ceil(wordCount * 1.3);
}

// =====================================================
// Rate Limiting
// =====================================================

/**
 * Rate limits by model (requests per minute)
 */
export const RATE_LIMITS: Record<LLMModel, number> = {
  'claude-sonnet-4-5': 50, // 50 RPM
  'claude-sonnet-3-5': 50,
  'gpt-4': 60, // 60 RPM
  'gpt-4-turbo': 60,
};

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxRetries: number; // Default: 3
  initialDelayMs: number; // Default: 1000
  maxDelayMs: number; // Default: 8000
  backoffMultiplier: number; // Default: 2 (exponential)
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 8000,
  backoffMultiplier: 2,
};

/**
 * Calculate retry delay with exponential backoff
 */
export function calculateRetryDelay(retryCount: number, config: RetryConfig = DEFAULT_RETRY_CONFIG): number {
  const delay = config.initialDelayMs * Math.pow(config.backoffMultiplier, retryCount);
  return Math.min(delay, config.maxDelayMs);
}

// =====================================================
// Content Quality Assessment
// =====================================================

/**
 * Quality metrics for manual review
 */
export interface ContentQualityMetrics {
  accuracy: number; // 0-100 (factual accuracy)
  relevance: number; // 0-100 (relevance to target query)
  aeoOptimization: number; // 0-100 (AEO best practices)
  readability: number; // 0-100 (clarity, flow, grammar)
  completeness: number; // 0-100 (covers key topics)
  overall: number; // Weighted average
}

/**
 * Calculate overall quality score from metrics
 */
export function calculateQualityScore(metrics: ContentQualityMetrics): number {
  const weights = {
    accuracy: 0.25,
    relevance: 0.25,
    aeoOptimization: 0.2,
    readability: 0.15,
    completeness: 0.15,
  };

  return Math.round(
    metrics.accuracy * weights.accuracy +
    metrics.relevance * weights.relevance +
    metrics.aeoOptimization * weights.aeoOptimization +
    metrics.readability * weights.readability +
    metrics.completeness * weights.completeness
  );
}

// =====================================================
// Export Types
// =====================================================

export type ContentExportFormat = 'markdown' | 'html' | 'pdf';

export interface ContentExportOptions {
  generationId: string;
  format: ContentExportFormat;
  includeMetadata?: boolean; // Include brief, quality metrics, etc. (default: false)
  styling?: 'basic' | 'branded'; // HTML/PDF only (default: 'basic')
}

// =====================================================
// Bulk Generation Progress
// =====================================================

/**
 * Progress tracking for bulk generation
 */
export interface BulkGenerationProgress {
  jobId: string;
  total: number;
  completed: number;
  failed: number;
  inProgress: number;
  status: 'queued' | 'running' | 'completed' | 'failed';
  results: {
    briefId: string;
    generationId?: string;
    status: 'pending' | 'completed' | 'failed';
    error?: string;
  }[];
  startedAt: Date;
  completedAt?: Date;
  estimatedTimeRemainingMs?: number;
}

// =====================================================
// Validation
// =====================================================

export function validateGenerateContentInput(input: GenerateContentInput): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!input.briefId) {
    errors.push('Brief ID is required');
  }

  if (!input.organizationId) {
    errors.push('Organization ID is required');
  }

  if (input.model && !Object.keys(TOKEN_PRICING).includes(input.model)) {
    errors.push(`Invalid model: ${input.model}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateBulkGenerateInput(input: BulkGenerateContentInput): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!input.briefIds || input.briefIds.length === 0) {
    errors.push('At least one brief ID is required');
  }

  if (input.briefIds && input.briefIds.length > 50) {
    errors.push('Maximum 50 briefs per bulk generation job');
  }

  if (!input.organizationId) {
    errors.push('Organization ID is required');
  }

  if (input.maxConcurrent && (input.maxConcurrent < 1 || input.maxConcurrent > 5)) {
    errors.push('Max concurrent must be between 1 and 5');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
