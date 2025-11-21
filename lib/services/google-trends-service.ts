/**
 * Google Trends Service
 * Provides relative search volume data (0-100) for queries
 * Uses unofficial Google Trends API via library wrapper
 */

import { GoogleTrends } from 'google-trends-api';

export interface TrendsData {
  relativeVolume: number; // 0-100
  isTrending: boolean;
  trendDirection: 'rising' | 'stable' | 'falling';
  peakInterest?: number;
  peakDate?: Date;
}

/**
 * Get Google Trends data for a query
 * @param query - Search query text
 * @param geo - Geographic location (default: 'US')
 * @param timeframe - Number of days to look back (default: 90)
 * @returns Trends data or null if error
 */
export async function getTrendsData(
  query: string,
  geo: string = 'US',
  timeframe: number = 90 // days
): Promise<TrendsData | null> {
  try {
    const startTime = new Date(Date.now() - timeframe * 24 * 60 * 60 * 1000);

    const [interestOverTime, relatedQueries] = await Promise.all([
      GoogleTrends.interestOverTime({ keyword: query, geo, startTime }),
      GoogleTrends.relatedQueries({ keyword: query, geo }).catch(() => null),
    ]);

    const data = JSON.parse(interestOverTime);
    const timelineData = data.default?.timelineData || [];

    if (timelineData.length === 0) {
      console.warn('[Google Trends] No timeline data for query:', query);
      return null;
    }

    const avgInterest = calculateAverageInterest(timelineData);
    const trendDirection = detectTrendDirection(timelineData);
    const isTrending = trendDirection !== 'stable';

    // Find peak interest
    const peakData = timelineData.reduce(
      (max: any, d: any) => {
        const value = d.value?.[0] || 0;
        return value > max.value ? { value, date: new Date(d.time * 1000) } : max;
      },
      { value: 0, date: null as Date | null }
    );

    return {
      relativeVolume: Math.round(avgInterest),
      isTrending,
      trendDirection,
      peakInterest: peakData.value > 0 ? peakData.value : undefined,
      peakDate: peakData.date || undefined,
    };
  } catch (error) {
    console.warn('[Google Trends] Error fetching data for query:', query, error);
    return null;
  }
}

/**
 * Calculate average interest from timeline data
 */
function calculateAverageInterest(timelineData: any[]): number {
  if (!timelineData || timelineData.length === 0) return 0;
  const sum = timelineData.reduce((acc, d) => acc + (d.value?.[0] || 0), 0);
  return sum / timelineData.length;
}

/**
 * Detect trend direction from timeline data
 */
function detectTrendDirection(timelineData: any[]): 'rising' | 'stable' | 'falling' {
  if (!timelineData || timelineData.length < 2) return 'stable';

  const firstHalf = timelineData.slice(0, Math.floor(timelineData.length / 2));
  const secondHalf = timelineData.slice(Math.floor(timelineData.length / 2));

  const firstAvg = calculateAverageInterest(firstHalf);
  const secondAvg = calculateAverageInterest(secondHalf);

  if (firstAvg === 0) return secondAvg > 0 ? 'rising' : 'stable';

  const change = ((secondAvg - firstAvg) / firstAvg) * 100;

  if (change > 10) return 'rising';
  if (change < -10) return 'falling';
  return 'stable';
}

