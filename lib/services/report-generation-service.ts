/**
 * Report Generation Service
 * Phase 6: White-Label Reporting
 *
 * Generates professional PDF reports for AEO assessments
 */

import { calculateAEOScore } from './aeo-score-service';
import { calculateCompetitiveBenchmark } from './competitive-analysis-service';
import { generateCharts } from './chart-generation-service';
import {
  aggregateGroupCitations,
  calculateGroupVisibilityScore,
  getGroupTrends,
  getGroupCompetitiveBenchmark,
} from './brand-group-aggregation-service';
import { getBrandGroupWithMembers } from '@/app/actions/brand-groups';
import type { ReportCustomizationOptions, ReportData } from '@/types/report';

interface GenerateReportInput {
  organizationId: string;
  organizationDomain: string;
  competitorDomains: string[];
  dateRangeDays?: number;
  customization?: ReportCustomizationOptions;
}

/**
 * Generate PDF report for an AEO assessment
 */
export async function generateAssessmentReport(
  input: GenerateReportInput
): Promise<Buffer> {
  const {
    organizationId,
    organizationDomain,
    competitorDomains,
    dateRangeDays = 90,
    customization = {},
  } = input;

  console.log('[Report Generation] Starting report generation:', {
    organizationId,
    organizationDomain,
    competitorCount: competitorDomains.length,
  });

  // 1. Calculate AEO score
  const aeoScore = await calculateAEOScore({
    organizationId,
    dateRangeDays,
  });

  console.log('[Report Generation] AEO score calculated:', aeoScore.overall);

  // 2. Calculate competitive benchmark
  const competitiveBenchmark = await calculateCompetitiveBenchmark({
    organizationId,
    organizationDomain,
    competitorDomains,
    dateRangeDays,
  });

  console.log('[Report Generation] Competitive benchmark calculated');

  // 3. Generate charts
  const charts = await generateCharts({
    aeoScore: {
      overall: aeoScore.overall,
      visibility: aeoScore.visibility,
      contentReadiness: aeoScore.contentReadiness,
      dataQuality: aeoScore.dataQuality,
      aiOptimization: aeoScore.aiOptimization,
    },
    competitiveBenchmark: {
      client: {
        name: organizationDomain,
        score: aeoScore.overall,
      },
      competitors: competitiveBenchmark.competitors.map((comp) => ({
        name: comp.domain,
        score: comp.overall,
      })),
    },
    accentColor: customization.accentColor || '#5B7CFF',
  });

  console.log('[Report Generation] Charts generated');

  // 4. Prepare report data
  const reportData: ReportData = {
    clientName: customization.clientName || organizationDomain,
    clientLogo: customization.clientLogo,
    consultantName: customization.consultantName || 'Consultant',
    assessmentDate: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    aeoScore: {
      overall: aeoScore.overall,
      visibility: aeoScore.visibility,
      contentReadiness: aeoScore.contentReadiness,
      dataQuality: aeoScore.dataQuality,
      aiOptimization: aeoScore.aiOptimization,
    },
    competitiveBenchmark: {
      client: {
        name: organizationDomain,
        score: aeoScore.overall,
      },
      competitors: competitiveBenchmark.competitors
        .map((comp) => ({
          name: comp.domain,
          score: comp.overall,
        }))
        .slice(0, 5), // Top 5 competitors only
      rank: competitiveBenchmark.marketPosition.rank,
      total: competitiveBenchmark.marketPosition.totalCompetitors + 1, // +1 for client
    },
    charts,
    customExecutiveSummary: customization.customExecutiveSummary,
    customRecommendations: customization.customRecommendations,
    brandingTemplate: customization.brandingTemplate || 'accenture-song',
  };

  // 5. Generate PDF
  console.log('[Report Generation] Rendering PDF document');

  // Dynamic import to avoid server/client issues
  const { AssessmentReportDocument } = await import(
    '@/components/reports/pdf/report-document'
  );
  const { pdf } = await import('@react-pdf/renderer');

  const pdfDoc = AssessmentReportDocument(reportData);

  // Convert stream to buffer
  const stream = await pdf(pdfDoc).toBlob();
  const arrayBuffer = await stream.arrayBuffer();
  const pdfBuffer = Buffer.from(arrayBuffer);

  console.log('[Report Generation] Report generation complete');

  return pdfBuffer;
}

/**
 * Generate report summary data (without PDF rendering)
 * Useful for previews and data validation
 */
export async function generateReportData(
  input: GenerateReportInput
): Promise<ReportData> {
  const {
    organizationId,
    organizationDomain,
    competitorDomains,
    dateRangeDays = 90,
    customization = {},
  } = input;

  // Calculate AEO score
  const aeoScore = await calculateAEOScore({
    organizationId,
    dateRangeDays,
  });

  // Calculate competitive benchmark
  const competitiveBenchmark = await calculateCompetitiveBenchmark({
    organizationId,
    organizationDomain,
    competitorDomains,
    dateRangeDays,
  });

  // Generate charts
  const charts = await generateCharts({
    aeoScore: {
      overall: aeoScore.overall,
      visibility: aeoScore.visibility,
      contentReadiness: aeoScore.contentReadiness,
      dataQuality: aeoScore.dataQuality,
      aiOptimization: aeoScore.aiOptimization,
    },
    competitiveBenchmark: {
      client: {
        name: organizationDomain,
        score: aeoScore.overall,
      },
      competitors: competitiveBenchmark.competitors.map((comp) => ({
        name: comp.domain,
        score: comp.overall,
      })),
    },
    accentColor: customization.accentColor || '#5B7CFF',
  });

  return {
    clientName: customization.clientName || organizationDomain,
    clientLogo: customization.clientLogo,
    consultantName: customization.consultantName || 'Consultant',
    assessmentDate: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    aeoScore: {
      overall: aeoScore.overall,
      visibility: aeoScore.visibility,
      contentReadiness: aeoScore.contentReadiness,
      dataQuality: aeoScore.dataQuality,
      aiOptimization: aeoScore.aiOptimization,
    },
    competitiveBenchmark: {
      client: {
        name: organizationDomain,
        score: aeoScore.overall,
      },
      competitors: competitiveBenchmark.competitors
        .map((comp) => ({
          name: comp.domain,
          score: comp.overall,
        }))
        .slice(0, 5),
      rank: competitiveBenchmark.marketPosition.rank,
      total: competitiveBenchmark.marketPosition.totalCompetitors + 1,
    },
    charts,
    customExecutiveSummary: customization.customExecutiveSummary,
    customRecommendations: customization.customRecommendations,
    brandingTemplate: customization.brandingTemplate || 'accenture-song',
  };
}

/**
 * Generate PDF report for a brand group
 * Aggregates metrics across all brands in the group
 */
export async function generateGroupReport(
  input: {
    organizationId: string;
    groupId: string;
    competitorGroupIds?: string[];
    dateRangeDays?: number;
    customization?: ReportCustomizationOptions;
  }
): Promise<Buffer> {
  const {
    organizationId,
    groupId,
    competitorGroupIds = [],
    dateRangeDays = 90,
    customization = {},
  } = input;

  console.log('[Report Generation] Starting group report generation:', {
    organizationId,
    groupId,
    competitorGroupCount: competitorGroupIds.length,
  });

  // 1. Get group details
  const groupResult = await getBrandGroupWithMembers(groupId);
  if (!groupResult.success || !groupResult.data) {
    throw new Error('Brand group not found');
  }

  const group = groupResult.data;
  const memberCount = group.member_count || 0;

  // 2. Calculate aggregated metrics
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - dateRangeDays);

  const [citationSummary, visibilityScore, trends, benchmark] = await Promise.all([
    aggregateGroupCitations(groupId, startDate, endDate),
    calculateGroupVisibilityScore(groupId),
    getGroupTrends(groupId, 'day'),
    competitorGroupIds.length > 0
      ? getGroupCompetitiveBenchmark(groupId, competitorGroupIds)
      : Promise.resolve({ targetGroup: null, competitors: [] }),
  ]);

  console.log('[Report Generation] Group metrics calculated:', {
    totalCitations: citationSummary?.total_citations,
    visibilityScore,
  });

  // 3. Generate charts (using aggregated metrics)
  const charts = await generateCharts({
    aeoScore: {
      overall: visibilityScore || 0,
      visibility: visibilityScore || 0,
      contentReadiness: 0, // TODO: Calculate from aggregated data
      dataQuality: 0, // TODO: Calculate from aggregated data
      aiOptimization: 0, // TODO: Calculate from aggregated data
    },
    competitiveBenchmark: {
      client: {
        name: group.name,
        score: visibilityScore || 0,
      },
      competitors: benchmark.competitors.map((comp) => ({
        name: comp.group_name,
        score: comp.visibility_score,
      })),
    },
    accentColor: customization.accentColor || group.color || '#5B7CFF',
  });

  console.log('[Report Generation] Charts generated');

  // 4. Prepare report data
  const reportData: ReportData = {
    clientName: customization.clientName || group.name,
    clientLogo: customization.clientLogo,
    consultantName: customization.consultantName || 'Consultant',
    assessmentDate: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    aeoScore: {
      overall: visibilityScore || 0,
      visibility: visibilityScore || 0,
      contentReadiness: 0,
      dataQuality: 0,
      aiOptimization: 0,
    },
    competitiveBenchmark: {
      client: {
        name: group.name,
        score: visibilityScore || 0,
      },
      competitors: benchmark.competitors
        .map((comp) => ({
          name: comp.group_name,
          score: comp.visibility_score,
        }))
        .slice(0, 5),
      rank: 1, // TODO: Calculate rank
      total: benchmark.competitors.length + 1,
    },
    charts,
    customExecutiveSummary: customization.customExecutiveSummary || 
      `This report aggregates metrics across ${memberCount} brands in the ${group.name} group.`,
    customRecommendations: customization.customRecommendations,
    brandingTemplate: customization.brandingTemplate || 'accenture-song',
  };

  // 5. Generate PDF
  console.log('[Report Generation] Rendering PDF document');

  const { AssessmentReportDocument } = await import(
    '@/components/reports/pdf/report-document'
  );
  const { pdf } = await import('@react-pdf/renderer');

  const pdfDoc = AssessmentReportDocument(reportData);

  const stream = await pdf(pdfDoc).toBlob();
  const arrayBuffer = await stream.arrayBuffer();
  const pdfBuffer = Buffer.from(arrayBuffer);

  console.log('[Report Generation] Group report generation complete');

  return pdfBuffer;
}
