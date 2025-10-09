/**
 * Brand Intelligence Export Actions
 *
 * Export comprehensive brand intelligence data including mentions,
 * narratives, and query correlations.
 */

'use server';

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { getBrandMentionService } from '@/lib/services/brand-mention-service';
import { getNarrativeService } from '@/lib/services/narrative-service';
import { getBrands } from './brands';

interface BrandIntelligenceExport {
  generated_at: string;
  organization_id: string;
  period_start?: string;
  period_end?: string;
  brands: {
    brand_name: string;
    is_your_brand: boolean;
    is_competitor: boolean;
    visibility_score: any;
    mention_count: number;
    citation_count: number;
    avg_sentiment: number;
    narratives: any[];
    top_queries: any[];
  }[];
  overall_stats: {
    total_brands: number;
    total_mentions: number;
    total_narratives: number;
    total_queries_tracked: number;
    sentiment_distribution: {
      positive: number;
      neutral: number;
      negative: number;
      mixed: number;
    };
  };
}

/**
 * Export comprehensive brand intelligence data
 */
export async function exportBrandIntelligence(
  startDate?: Date,
  endDate?: Date
) {
  try {
    const { orgId } = await getUserOrgContext();

    // Get all brands
    const brandsResult = await getBrands();
    if (!brandsResult.success || !brandsResult.data) {
      return {
        success: false,
        error: 'Failed to fetch brands data',
      };
    }

    const brands = brandsResult.data;
    const brandService = getBrandMentionService();
    const narrativeService = getNarrativeService();

    // Build export data
    const exportData: BrandIntelligenceExport = {
      generated_at: new Date().toISOString(),
      organization_id: orgId,
      period_start: startDate?.toISOString(),
      period_end: endDate?.toISOString(),
      brands: [],
      overall_stats: {
        total_brands: brands.length,
        total_mentions: 0,
        total_narratives: 0,
        total_queries_tracked: 0,
        sentiment_distribution: {
          positive: 0,
          neutral: 0,
          negative: 0,
          mixed: 0,
        },
      },
    };

    // Gather data for each brand
    for (const brand of brands) {
      try {
        // Get visibility score
        const visibilityScore = await brandService.getBrandVisibilityScore(
          brand.id,
          orgId,
          startDate,
          endDate
        );

        // Get top narratives
        const narratives = await narrativeService.getThemeDistribution(
          brand.id,
          orgId,
          startDate,
          endDate
        );

        exportData.brands.push({
          brand_name: brand.brand_name,
          is_your_brand: brand.is_your_brand,
          is_competitor: brand.is_competitor,
          visibility_score: visibilityScore,
          mention_count: visibilityScore?.mention_count || 0,
          citation_count: visibilityScore?.citation_count || 0,
          avg_sentiment: visibilityScore?.avg_sentiment || 0,
          narratives: narratives || [],
          top_queries: [], // Could be enhanced with query correlation
        });

        // Update overall stats
        exportData.overall_stats.total_mentions +=
          visibilityScore?.mention_count || 0;
      } catch (error) {
        console.error(`Error processing brand ${brand.id}:`, error);
      }
    }

    return {
      success: true,
      data: exportData,
    };
  } catch (error) {
    console.error('Error exporting brand intelligence:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed',
    };
  }
}

/**
 * Export brand intelligence as JSON file
 */
export async function exportBrandIntelligenceJSON(
  startDate?: Date,
  endDate?: Date
) {
  const result = await exportBrandIntelligence(startDate, endDate);

  if (!result.success || !result.data) {
    return result;
  }

  // Convert to JSON string
  const jsonData = JSON.stringify(result.data, null, 2);

  return {
    success: true,
    data: {
      filename: `brand-intelligence-${new Date().toISOString().split('T')[0]}.json`,
      content: jsonData,
      mimeType: 'application/json',
    },
  };
}

/**
 * Export brand intelligence as CSV
 */
export async function exportBrandIntelligenceCSV(
  startDate?: Date,
  endDate?: Date
) {
  const result = await exportBrandIntelligence(startDate, endDate);

  if (!result.success || !result.data) {
    return result;
  }

  // Convert to CSV
  const headers = [
    'Brand Name',
    'Type',
    'Visibility Score',
    'Mention Count',
    'Citation Count',
    'Citation Rate %',
    'Avg Sentiment',
    'Grade',
  ];

  const rows = result.data.brands.map((brand) => [
    brand.brand_name,
    brand.is_your_brand ? 'Your Brand' : brand.is_competitor ? 'Competitor' : 'Other',
    brand.visibility_score?.score?.toFixed(1) || 'N/A',
    brand.mention_count,
    brand.citation_count,
    brand.visibility_score?.citation_rate?.toFixed(1) || 'N/A',
    brand.avg_sentiment?.toFixed(2) || 'N/A',
    brand.visibility_score?.grade || 'N/A',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');

  return {
    success: true,
    data: {
      filename: `brand-intelligence-${new Date().toISOString().split('T')[0]}.csv`,
      content: csvContent,
      mimeType: 'text/csv',
    },
  };
}
