/**
 * Core types for Clear Cite application
 */

// Stakeholder persona types - all 24 personas across organizational hierarchy
export type StakeholderPersona =
  // Level 1: C-Suite
  | 'ceo'
  | 'cfo'
  | 'cto'
  | 'cmo'
  // Level 2: VP/Director
  | 'vp_engineering'
  | 'vp_sales'
  | 'vp_operations'
  | 'director_product'
  // Level 3: Manager
  | 'engineering_manager'
  | 'product_manager'
  | 'marketing_manager'
  | 'operations_manager'
  // Level 4: Team Lead
  | 'tech_lead'
  | 'project_manager'
  | 'team_supervisor'
  | 'scrum_master'
  // Level 5: Senior IC
  | 'senior_engineer'
  | 'senior_analyst'
  | 'senior_designer'
  | 'solution_architect'
  // Level 6: Operator
  | 'developer'
  | 'data_analyst'
  | 'coordinator'
  | 'support_engineer';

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
