/**
 * Core types for AEO/GEO application
 */

// Stakeholder persona types
export type StakeholderPersona = 'customer' | 'employee' | 'investor' | 'partner';

// Journey stage in buying process
export type JourneyStage = 'awareness' | 'consideration' | 'decision';

// Query generation input
export interface QueryGenerationInput {
  persona: StakeholderPersona;
  businessContext: string;
  industryVertical?: string;
  count?: number;
}

// Generated query structure
export interface GeneratedQuery {
  id: string;
  text: string;
  persona: StakeholderPersona;
  journeyStage: JourneyStage;
  problemFocused: boolean;
  brandMentions: string[];
  createdAt: Date;
}

// LLM provider types
export type LLMProvider = 'claude' | 'gemini' | 'gpt4' | 'perplexity';

// LLM response capture
export interface LLMResponse {
  id: string;
  queryId: string;
  provider: LLMProvider;
  responseText: string;
  citations: Citation[];
  generatedAt: Date;
  metadata: {
    model: string;
    tokensUsed?: number;
    latencyMs?: number;
    cost?: number;
  };
}

// Citation information
export interface Citation {
  source: string;
  url?: string;
  brandMention: boolean;
  attributionStrength: 'primary' | 'secondary' | 'mention';
  snippet: string;
}

// LLM-as-a-Judge evaluation
export interface EvaluationResult {
  id: string;
  responseId: string;
  citationVisibility: boolean;
  attributedAuthority: number; // 0-10 score
  narrativeAlignment: number; // 0-10 score
  competitivePresence: CompetitorMention[];
  evaluatedAt: Date;
  judgeModel: LLMProvider;
  confidence: number; // 0-100%
}

// Competitor mention
export interface CompetitorMention {
  competitor: string;
  strength: number; // 0-10
  context: string;
}

// Citation opportunity
export interface CitationOpportunity {
  queryId: string;
  query: string;
  missingCitations: LLMProvider[];
  competitorAdvantage: CompetitorMention[];
  recommendedAction: string;
  priority: 'high' | 'medium' | 'low';
}
