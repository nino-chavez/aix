/**
 * Report Types
 * Phase 6: White-Label Reporting
 */

export interface ReportCustomizationOptions {
  clientName?: string;
  clientLogo?: string; // Base64 encoded image
  consultantName?: string;
  customExecutiveSummary?: string;
  customRecommendations?: string;
  brandingTemplate?: 'accenture-song' | 'generic' | 'custom';
  accentColor?: string;
  competitorIds?: string[]; // Top N competitor IDs to include
}

export interface ReportData {
  clientName: string;
  clientLogo?: string;
  consultantName: string;
  assessmentDate: string;
  aeoScore: {
    overall: number;
    visibility: number;
    contentReadiness: number;
    dataQuality: number;
    aiOptimization: number;
  };
  competitiveBenchmark: {
    client: { name: string; score: number };
    competitors: Array<{ name: string; score: number }>;
    rank: number; // Client's rank (e.g., 3 if #3 of 6)
    total: number; // Total brands benchmarked
  };
  charts: {
    gaugeChart: string; // Base64 data URI
    dimensionChart: string;
    competitiveChart: string;
  };
  customExecutiveSummary?: string;
  customRecommendations?: string;
  brandingTemplate: 'accenture-song' | 'generic' | 'custom';
}

export interface AssessmentData {
  id: string;
  organizationId: string;
  targetDomain: string;
  createdAt: string;
  aeoScore: {
    overall: number;
    visibility: number;
    contentReadiness: number;
    dataQuality: number;
    aiOptimization: number;
  };
  competitiveBenchmark?: {
    client: { name: string; score: number };
    competitors: Array<{ name: string; score: number }>;
  };
}
