/**
 * Type definitions for Consultant Dashboard & Tools (Feature 9)
 *
 * Multi-client management, engagement tracking, and recommendation templates
 */

/**
 * Engagement status
 */
export type EngagementStatus =
  | 'prospecting' // Initial contact, not yet engaged
  | 'assessment' // Assessment in progress
  | 'proposal' // Proposal submitted, awaiting decision
  | 'active' // Active engagement (strategy, implementation, etc.)
  | 'monitoring' // Ongoing monitoring and optimization
  | 'paused' // Engagement paused (not cancelled)
  | 'completed' // Engagement successfully completed
  | 'cancelled'; // Engagement cancelled

/**
 * Service tier based on investment level
 */
export type ServiceTier = 'starter' | 'growth' | 'enterprise';

/**
 * Client summary for consultant dashboard
 */
export interface ClientSummary {
  organizationId: string;
  organizationName: string;
  domain: string;
  consultantId: string; // User ID of assigned consultant
  engagementStatus: EngagementStatus;
  serviceTier: ServiceTier | null; // null if not yet engaged

  // Latest AEO score metrics
  currentScore: {
    overall: number; // 0-100
    visibility: number;
    contentReadiness: number;
    dataQuality: number;
    aiOptimization: number;
    status: 'critical' | 'needs-improvement' | 'good' | 'excellent';
    lastAssessmentDate: Date;
  } | null; // null if no assessment yet

  // Trend indicators
  scoreTrend: 'up' | 'down' | 'stable' | 'unknown'; // unknown if < 2 assessments
  monthOverMonthChange: number; // Points change from previous month

  // Engagement metrics
  assessmentCount: number; // Total assessments completed
  lastActivityDate: Date; // Last assessment or interaction
  daysSinceLastActivity: number;

  // Opportunity indicators
  estimatedOpportunity: number; // Estimated $ value of service opportunity
  criticalIssuesCount: number; // Number of critical issues identified
  highPriorityRecommendationsCount: number; // Number of high-priority recommendations

  // Contact information
  primaryContactName: string | null;
  primaryContactEmail: string | null;

  createdAt: Date;
  updatedAt: Date;
}

/**
 * Consultant dashboard summary
 */
export interface ConsultantDashboard {
  consultantId: string;
  consultantName: string;
  consultantEmail: string;

  // Portfolio overview
  totalClients: number;
  clientsByStatus: {
    prospecting: number;
    assessment: number;
    proposal: number;
    active: number;
    monitoring: number;
    paused: number;
    completed: number;
    cancelled: number;
  };
  clientsByTier: {
    starter: number;
    growth: number;
    enterprise: number;
    unassigned: number; // Not yet engaged
  };

  // Performance metrics
  totalPipelineValue: number; // Sum of all estimated opportunities
  averageClientScore: number; // Average AEO score across all clients
  clientsNeedingAttention: number; // Clients with no activity in 30+ days

  // Recent activity
  recentAssessments: number; // Assessments in last 7 days
  upcomingDeadlines: number; // Proposals/reports due in next 7 days

  // Client list
  clients: ClientSummary[];

  generatedAt: Date;
}

/**
 * Recommendation template type
 */
export type RecommendationTemplateType =
  | 'low_visibility' // Low citation rate across queries
  | 'poor_content_readiness' // Missing Schema.org, low factual density
  | 'data_quality_issues' // Low-authority citations, poor diversity
  | 'ai_optimization_gaps' // Not optimized for AI systems
  | 'crawler_blocking' // AI bots blocked in robots.txt
  | 'missing_structured_data' // No Schema.org markup
  | 'low_factual_density' // Content lacks specific facts/entities
  | 'competitor_displacement' // Competitors ranking higher
  | 'content_gaps' // Missing high-value queries
  | 'technical_seo'; // Technical issues blocking AI crawlers

/**
 * Service offering mapped to recommendation
 */
export interface ServiceOffering {
  tier: ServiceTier;
  name: string;
  description: string;
  priceRange: {
    min: number;
    max: number;
  };
  deliverables: string[];
  timeline: string; // e.g., "4-6 weeks"
  expectedImpact: string;
}

/**
 * Recommendation template
 */
export interface RecommendationTemplate {
  id: string;
  type: RecommendationTemplateType;
  title: string;
  description: string;

  // Trigger conditions
  triggers: {
    scoreThreshold?: {
      dimension: 'overall' | 'visibility' | 'contentReadiness' | 'dataQuality' | 'aiOptimization';
      operator: '<' | '<=' | '>' | '>=';
      value: number;
    }[];
    criticalIssues?: string[]; // List of critical issue types that trigger this
  };

  // Recommendation details
  priority: 'critical' | 'high' | 'medium' | 'low';
  category: 'strategy' | 'technical' | 'content' | 'monitoring';

  // Service mapping
  serviceOfferings: ServiceOffering[];

  // Template content (supports variables like {{organizationName}}, {{currentScore}})
  problemStatement: string;
  solutionOverview: string;
  implementationSteps: string[];
  successMetrics: string[];

  // Customization
  isCustomizable: boolean;
  customFields?: {
    name: string;
    type: 'text' | 'number' | 'select';
    options?: string[]; // For select type
    required: boolean;
  }[];

  createdAt: Date;
  updatedAt: Date;
}

/**
 * Generated recommendation (from template)
 */
export interface GeneratedRecommendation {
  id: string;
  organizationId: string;
  templateId: string;
  type: RecommendationTemplateType;

  // Populated content
  title: string;
  problemStatement: string;
  solutionOverview: string;
  implementationSteps: string[];
  successMetrics: string[];

  // Service offering
  recommendedTier: ServiceTier;
  recommendedService: ServiceOffering;
  estimatedValue: number; // $ value

  // Priority and status
  priority: 'critical' | 'high' | 'medium' | 'low';
  status: 'pending' | 'presented' | 'accepted' | 'rejected' | 'in_progress' | 'completed';

  // Customization
  customData?: Record<string, unknown>;

  // Tracking
  generatedAt: Date;
  presentedAt?: Date;
  acceptedAt?: Date;
  completedAt?: Date;

  // Notes
  consultantNotes?: string;
}

/**
 * Auto-recommendation input
 */
export interface AutoRecommendationInput {
  organizationId: string;
  currentScores: {
    overall: number;
    visibility: number;
    contentReadiness: number;
    dataQuality: number;
    aiOptimization: number;
  };
  criticalIssues: string[];
  serviceTier?: ServiceTier; // Current tier if already engaged
}

/**
 * Auto-recommendation result
 */
export interface AutoRecommendationResult {
  organizationId: string;
  recommendations: GeneratedRecommendation[];
  totalEstimatedValue: number; // Sum of all recommendation values
  priorityBreakdown: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  categoryBreakdown: {
    strategy: number;
    technical: number;
    content: number;
    monitoring: number;
  };
  generatedAt: Date;
}

/**
 * Engagement update input
 */
export interface EngagementUpdateInput {
  organizationId: string;
  consultantId: string;
  status?: EngagementStatus;
  serviceTier?: ServiceTier;
  primaryContactName?: string;
  primaryContactEmail?: string;
  notes?: string;
}

/**
 * Quick action for client
 */
export interface ClientQuickAction {
  type:
    | 'run_assessment' // Run new AEO assessment
    | 'generate_report' // Generate PDF report
    | 'view_trends' // View historical trends
    | 'update_engagement' // Update engagement status
    | 'add_note'; // Add consultant note
  label: string;
  url?: string; // Navigation URL
  requiresConfirmation?: boolean;
}

/**
 * Service tier pricing
 */
export const SERVICE_TIER_PRICING: Record<
  ServiceTier,
  {
    name: string;
    priceRange: { min: number; max: number };
    description: string;
    includes: string[];
  }
> = {
  starter: {
    name: 'Starter',
    priceRange: { min: 75000, max: 150000 },
    description: 'Initial assessment and strategy for small-to-mid-sized brands',
    includes: [
      'AEO Readiness Score assessment',
      'Competitive benchmarking (5-10 competitors)',
      'Strategic recommendations report',
      'Implementation roadmap',
      '30-day follow-up assessment',
    ],
  },
  growth: {
    name: 'Growth',
    priceRange: { min: 250000, max: 500000 },
    description: 'Comprehensive strategy and implementation for growing brands',
    includes: [
      'Everything in Starter',
      'Technical implementation (Schema.org, crawlability)',
      'Content gap analysis and production plan',
      'Citation source optimization',
      'Quarterly assessments (3 months)',
      'Ongoing optimization support',
    ],
  },
  enterprise: {
    name: 'Enterprise',
    priceRange: { min: 750000, max: 1450000 },
    description: 'Full-service AEO transformation for enterprise brands',
    includes: [
      'Everything in Growth',
      'Content production (50-100 pieces)',
      'Advanced AI optimization',
      'Multi-market/multi-language support',
      'Dedicated account manager',
      'Monthly assessments (12 months)',
      'Executive reporting and ROI tracking',
    ],
  },
};
