/**
 * ROI Calculation Service
 * Feature 8: ROI Tracking & Attribution
 *
 * Calculates return on investment for AEO optimization efforts,
 * combining GA4 traffic data with AEO score improvements.
 */

import { createClient } from '@supabase/supabase-js';
import type {
  ROICalculationInput,
  ROICalculationResult,
  BeforeAfterComparison,
  ROIDashboard,
  ROIRecommendation,
} from '@/types/roi-tracking';
import { integrateGA4 } from './ga4-integration-service';
import { analyzeHistoricalTrends, getLatestSnapshot } from './historical-trend-service';

// Initialize Supabase client for server-side operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Calculate ROI metrics
 *
 * @param input ROI calculation input with investment and baseline data
 * @returns ROI calculation result with impact and forecast
 */
export async function calculateROI(input: ROICalculationInput): Promise<ROICalculationResult> {
  const { organizationId, dateRange, investment, baseline } = input;

  // Validate investment data
  if (!investment || investment.totalCost <= 0) {
    throw new Error('Investment data is required to calculate ROI');
  }

  // Validate baseline data
  if (!baseline || baseline.aeoScore <= 0) {
    throw new Error('Baseline metrics are required to calculate ROI. Please run an initial assessment.');
  }

  // Get current AEO score
  const latestSnapshot = await getLatestSnapshot(organizationId);
  if (!latestSnapshot) {
    throw new Error('No current AEO score found. Please run an assessment.');
  }

  const currentAEOScore = latestSnapshot.overall;

  // Get GA4 configuration to fetch current traffic data
  const { data: ga4Config } = await supabase
    .from('ga4_configurations')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('is_active', true)
    .single();

  let currentAITrafficSessions = baseline.aiTrafficSessions;
  let currentAITrafficRevenue = baseline.aiTrafficRevenue;

  // If GA4 is connected, fetch real current data
  if (ga4Config) {
    try {
      const ga4Result = await integrateGA4({
        organizationId,
        ga4Config: {
          propertyId: ga4Config.property_id,
          measurementId: ga4Config.measurement_id,
          credentialsJson: ga4Config.credentials_json,
          startDate: new Date(ga4Config.start_date),
          timezone: ga4Config.timezone,
        },
        dateRange,
      });

      currentAITrafficSessions = ga4Result.aiTraffic.total.sessions;
      currentAITrafficRevenue = ga4Result.aiTraffic.total.revenue;
    } catch (error) {
      console.error('[ROI] Failed to fetch GA4 data:', error);
      // Fall back to baseline + estimated growth
      const estimatedGrowth = (currentAEOScore - baseline.aeoScore) * 0.01; // 1% traffic per score point
      currentAITrafficSessions = Math.round(baseline.aiTrafficSessions * (1 + estimatedGrowth));
      currentAITrafficRevenue = baseline.aiTrafficRevenue * (1 + estimatedGrowth);
    }
  } else {
    // Estimate current metrics based on score improvement
    const estimatedGrowth = (currentAEOScore - baseline.aeoScore) * 0.01; // 1% traffic per score point
    currentAITrafficSessions = Math.round(baseline.aiTrafficSessions * (1 + estimatedGrowth));
    currentAITrafficRevenue = baseline.aiTrafficRevenue * (1 + estimatedGrowth);
  }

  // Calculate impact
  const trafficGrowth =
    baseline.aiTrafficSessions > 0
      ? ((currentAITrafficSessions - baseline.aiTrafficSessions) / baseline.aiTrafficSessions) * 100
      : 0;

  const revenueGrowth = currentAITrafficRevenue - baseline.aiTrafficRevenue;
  const scoreImprovement = currentAEOScore - baseline.aeoScore;

  // Calculate ROI metrics
  const netReturn = revenueGrowth;
  const returnOnInvestment = investment.totalCost > 0 ? (netReturn / investment.totalCost) * 100 : 0;
  const revenueMultiple = investment.totalCost > 0 ? revenueGrowth / investment.totalCost : 0;

  // Calculate payback period (months)
  // Assuming linear monthly revenue growth
  const monthsDiff = (dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24 * 30);
  const monthlyRevenue = monthsDiff > 0 ? revenueGrowth / monthsDiff : 0;
  const paybackPeriod = monthlyRevenue > 0 ? investment.totalCost / monthlyRevenue : 0;

  // Forecast future performance
  const projectedMonthlyGrowth = monthlyRevenue;
  const projectedAnnualRevenue = currentAITrafficRevenue + monthlyRevenue * 12;
  const confidenceLevel = ga4Config ? 80 : 50; // Higher confidence if GA4 is connected

  const result: ROICalculationResult = {
    organizationId,
    dateRange,
    investment: {
      assessmentCost: investment.assessmentCost,
      strategyCost: investment.strategyCost,
      implementationCost: investment.implementationCost,
      totalCost: investment.totalCost,
    },
    baseline: {
      aiTrafficSessions: baseline.aiTrafficSessions,
      aiTrafficRevenue: baseline.aiTrafficRevenue,
      aeoScore: baseline.aeoScore,
    },
    current: {
      aiTrafficSessions: currentAITrafficSessions,
      aiTrafficRevenue: currentAITrafficRevenue,
      aeoScore: currentAEOScore,
    },
    impact: {
      trafficGrowth: Math.round(trafficGrowth * 100) / 100,
      revenueGrowth: Math.round(revenueGrowth * 100) / 100,
      scoreImprovement,
    },
    roi: {
      returnOnInvestment: Math.round(returnOnInvestment * 100) / 100,
      paybackPeriod: Math.round(paybackPeriod * 100) / 100,
      netReturn: Math.round(netReturn * 100) / 100,
      revenueMultiple: Math.round(revenueMultiple * 100) / 100,
    },
    forecast: {
      projectedAnnualRevenue: Math.round(projectedAnnualRevenue * 100) / 100,
      projectedMonthlyGrowth: Math.round(projectedMonthlyGrowth * 100) / 100,
      confidenceLevel,
    },
    calculatedAt: new Date(),
  };

  // Store ROI calculation in database
  await supabase.from('roi_calculations').insert({
    organization_id: organizationId,
    date_range_start: dateRange.start.toISOString(),
    date_range_end: dateRange.end.toISOString(),
    investment_assessment_cost: investment.assessmentCost,
    investment_strategy_cost: investment.strategyCost,
    investment_implementation_cost: investment.implementationCost,
    investment_total_cost: investment.totalCost,
    baseline_ai_traffic_sessions: baseline.aiTrafficSessions,
    baseline_ai_traffic_revenue: baseline.aiTrafficRevenue,
    baseline_aeo_score: baseline.aeoScore,
    current_ai_traffic_sessions: currentAITrafficSessions,
    current_ai_traffic_revenue: currentAITrafficRevenue,
    current_aeo_score: currentAEOScore,
    impact_traffic_growth: result.impact.trafficGrowth,
    impact_revenue_growth: result.impact.revenueGrowth,
    impact_score_improvement: scoreImprovement,
    roi_return_on_investment: result.roi.returnOnInvestment,
    roi_payback_period: result.roi.paybackPeriod,
    roi_net_return: result.roi.netReturn,
    roi_revenue_multiple: result.roi.revenueMultiple,
    forecast_projected_annual_revenue: result.forecast.projectedAnnualRevenue,
    forecast_projected_monthly_growth: result.forecast.projectedMonthlyGrowth,
    forecast_confidence_level: confidenceLevel,
  });

  return result;
}

/**
 * Generate before/after comparisons
 *
 * @param roiResult ROI calculation result
 * @returns Array of before/after comparisons
 */
function generateBeforeAfterComparisons(roiResult: ROICalculationResult): BeforeAfterComparison[] {
  const comparisons: BeforeAfterComparison[] = [];

  // AI Traffic Sessions comparison
  comparisons.push({
    organizationId: roiResult.organizationId,
    metric: 'AI Traffic Sessions',
    before: {
      value: roiResult.baseline.aiTrafficSessions,
      date: roiResult.dateRange.start,
      label: 'Before Optimization',
    },
    after: {
      value: roiResult.current.aiTrafficSessions,
      date: roiResult.dateRange.end,
      label: 'Current',
    },
    change: {
      absolute: roiResult.current.aiTrafficSessions - roiResult.baseline.aiTrafficSessions,
      percent: roiResult.impact.trafficGrowth,
      direction:
        roiResult.current.aiTrafficSessions > roiResult.baseline.aiTrafficSessions
          ? 'increase'
          : roiResult.current.aiTrafficSessions < roiResult.baseline.aiTrafficSessions
            ? 'decrease'
            : 'no-change',
    },
    visualization: 'bar',
  });

  // AI Traffic Revenue comparison
  comparisons.push({
    organizationId: roiResult.organizationId,
    metric: 'AI Traffic Revenue',
    before: {
      value: roiResult.baseline.aiTrafficRevenue,
      date: roiResult.dateRange.start,
      label: 'Before Optimization',
    },
    after: {
      value: roiResult.current.aiTrafficRevenue,
      date: roiResult.dateRange.end,
      label: 'Current',
    },
    change: {
      absolute: roiResult.impact.revenueGrowth,
      percent:
        roiResult.baseline.aiTrafficRevenue > 0
          ? (roiResult.impact.revenueGrowth / roiResult.baseline.aiTrafficRevenue) * 100
          : 0,
      direction:
        roiResult.current.aiTrafficRevenue > roiResult.baseline.aiTrafficRevenue
          ? 'increase'
          : roiResult.current.aiTrafficRevenue < roiResult.baseline.aiTrafficRevenue
            ? 'decrease'
            : 'no-change',
    },
    visualization: 'bar',
  });

  // AEO Score comparison
  comparisons.push({
    organizationId: roiResult.organizationId,
    metric: 'AEO Readiness Score',
    before: {
      value: roiResult.baseline.aeoScore,
      date: roiResult.dateRange.start,
      label: 'Baseline',
    },
    after: {
      value: roiResult.current.aeoScore,
      date: roiResult.dateRange.end,
      label: 'Current',
    },
    change: {
      absolute: roiResult.impact.scoreImprovement,
      percent:
        roiResult.baseline.aeoScore > 0 ? (roiResult.impact.scoreImprovement / roiResult.baseline.aeoScore) * 100 : 0,
      direction:
        roiResult.current.aeoScore > roiResult.baseline.aeoScore
          ? 'increase'
          : roiResult.current.aeoScore < roiResult.baseline.aeoScore
            ? 'decrease'
            : 'no-change',
    },
    visualization: 'number',
  });

  return comparisons;
}

/**
 * Generate ROI recommendations
 *
 * @param roiResult ROI calculation result (optional)
 * @param ga4Connected Whether GA4 is connected
 * @returns Array of ROI recommendations
 */
function generateROIRecommendations(
  roiResult: ROICalculationResult | null,
  ga4Connected: boolean
): ROIRecommendation[] {
  const recommendations: ROIRecommendation[] = [];

  // Recommendation 1: Connect GA4 if not connected
  if (!ga4Connected) {
    recommendations.push({
      type: 'connect_ga4',
      priority: 'critical',
      title: 'Connect Google Analytics 4',
      description:
        'Connect GA4 to track AI-referred traffic, conversions, and revenue in real-time. This will improve ROI calculation accuracy from 50% to 80% confidence.',
      expectedImpact: 'Accurate traffic attribution and 30% higher confidence in ROI forecasts',
      estimatedEffort: '15-30 minutes (one-time setup)',
      implementationSteps: [
        'Go to Settings > Integrations > Google Analytics',
        'Enter your GA4 Property ID and Measurement ID',
        'Upload service account credentials JSON',
        'Test connection and verify data sync',
      ],
    });
  }

  // Recommendation 2: Capture baseline if ROI not calculated
  if (!roiResult) {
    recommendations.push({
      type: 'capture_baseline',
      priority: 'high',
      title: 'Capture Baseline Metrics',
      description:
        'Run an initial AEO assessment and capture baseline metrics (current traffic, revenue, score) to enable ROI tracking and before/after comparisons.',
      expectedImpact: 'Enable ROI measurement and prove business impact of optimization efforts',
      estimatedEffort: '1-2 hours (includes assessment and data entry)',
      implementationSteps: [
        'Run comprehensive AEO assessment',
        'Document current AI traffic sessions (from GA4)',
        'Document current AI-referred revenue',
        'Record investment costs (assessment, strategy, implementation)',
        'Submit baseline data in ROI settings',
      ],
    });
  }

  // Recommendation 3: Increase tracking frequency if poor score
  if (roiResult && roiResult.current.aeoScore < 50) {
    recommendations.push({
      type: 'increase_tracking',
      priority: 'high',
      title: 'Increase Assessment Frequency',
      description:
        'Your AEO score is below 50 (needs improvement). Run assessments weekly to track optimization progress and identify quick wins.',
      expectedImpact: 'Faster identification of issues and 20-30% faster score improvement',
      estimatedEffort: '30 minutes per week',
      implementationSteps: [
        'Schedule weekly AEO assessments',
        'Review score changes and identify trends',
        'Prioritize low-hanging fruit optimizations',
        'Monitor competitor score changes',
      ],
    });
  }

  // Recommendation 4: Expand queries if low visibility
  if (roiResult && roiResult.current.aeoScore >= 0) {
    const latestSnapshot = roiResult.current;
    if (latestSnapshot.aeoScore < 60) {
      recommendations.push({
        type: 'expand_queries',
        priority: 'medium',
        title: 'Expand Query Coverage',
        description:
          'Run more queries across different topics and funnel stages to improve visibility and discover citation opportunities.',
        expectedImpact: '15-25 point improvement in Visibility score and 10-15% more citation opportunities',
        estimatedEffort: '2-3 hours (query generation and execution)',
        implementationSteps: [
          'Generate 50-100 additional queries',
          'Focus on awareness and consideration stages',
          'Cover adjacent topics and use cases',
          'Execute queries across all LLM providers',
          'Analyze results for new optimization opportunities',
        ],
      });
    }
  }

  // Recommendation 5: Improve content if low score
  if (roiResult && roiResult.current.aeoScore < 60) {
    recommendations.push({
      type: 'improve_content',
      priority: 'high',
      title: 'Improve Content Readiness',
      description:
        'Your content readiness score is low. Add structured data (Schema.org), improve factual density, and optimize for AI crawlers.',
      expectedImpact: '20-30 point improvement in Content Readiness and 25-40% more citations',
      estimatedEffort: '1-2 weeks (technical implementation)',
      implementationSteps: [
        'Run Structured Data Audit to identify missing markup',
        'Add Schema.org (Organization, Product, Article, FAQ)',
        'Increase factual density (add more entities, data, statistics)',
        'Ensure AI bots can crawl your site (check robots.txt)',
        'Optimize page load speed for AI crawlers',
      ],
    });
  }

  return recommendations;
}

/**
 * Generate comprehensive ROI dashboard
 *
 * @param organizationId Organization ID
 * @param dateRange Date range for analysis
 * @param investmentData Optional investment data for ROI calculation
 * @param baselineData Optional baseline metrics
 * @returns Complete ROI dashboard with all metrics
 */
export async function generateROIDashboard(
  organizationId: string,
  dateRange: { start: Date; end: Date },
  investmentData?: {
    assessmentCost: number;
    strategyCost: number;
    implementationCost: number;
    totalCost: number;
  },
  baselineData?: {
    aiTrafficSessions: number;
    aiTrafficRevenue: number;
    aeoScore: number;
  }
): Promise<ROIDashboard> {
  // Check if GA4 is connected
  const { data: ga4Config } = await supabase
    .from('ga4_configurations')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('is_active', true)
    .single();

  const ga4Connected = !!ga4Config;

  // Fetch GA4 data if connected
  let ga4Result = null;
  if (ga4Connected) {
    try {
      ga4Result = await integrateGA4({
        organizationId,
        ga4Config: {
          propertyId: ga4Config.property_id,
          measurementId: ga4Config.measurement_id,
          credentialsJson: ga4Config.credentials_json,
          startDate: new Date(ga4Config.start_date),
          timezone: ga4Config.timezone,
        },
        dateRange,
      });
    } catch (error) {
      console.error('[ROIDashboard] Failed to fetch GA4 data:', error);
    }
  }

  // Fetch historical trends
  const historicalTrends = await analyzeHistoricalTrends({
    organizationId,
    dateRange,
  });

  // Calculate ROI if investment and baseline data provided
  let roiCalculation = null;
  if (investmentData && baselineData) {
    try {
      roiCalculation = await calculateROI({
        organizationId,
        dateRange,
        investment: investmentData,
        baseline: baselineData,
      });
    } catch (error) {
      console.error('[ROIDashboard] Failed to calculate ROI:', error);
    }
  }

  // Generate before/after comparisons
  const beforeAfterComparisons = roiCalculation ? generateBeforeAfterComparisons(roiCalculation) : [];

  // Generate recommendations
  const recommendations = generateROIRecommendations(roiCalculation, ga4Connected);

  const dashboard: ROIDashboard = {
    organizationId,
    dateRange,
    ga4Integration: ga4Result,
    historicalTrends,
    roiCalculation,
    beforeAfterComparisons,
    recommendations,
    generatedAt: new Date(),
  };

  return dashboard;
}
