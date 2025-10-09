/**
 * Server Actions for Cost Forecasting
 * Provides statistical forecasting and scenario planning
 */

'use server';

import { createClient } from '@supabase/supabase-js';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import {
  linearRegressionForecast,
  exponentialSmoothingForecast,
  movingAverageForecast,
  recommendMethod,
  type DataPoint,
  type ForecastResult,
} from '@/lib/utils/cost-forecaster';

interface GetForecastParams {
  startDate: Date;
  endDate: Date;
  method: 'linear' | 'exponential' | 'moving_average' | 'auto';
  horizon: number; // days to forecast
  provider?: LLMProvider;
}

interface GetForecastResponse {
  success: boolean;
  data?: ForecastResult;
  recommendation?: {
    method: 'linear' | 'exponential' | 'moving_average';
    reason: string;
    confidence: 'high' | 'medium' | 'low';
  };
  error?: string;
}

/**
 * Get cost forecast using specified method
 */
export async function getForecast(
  params: GetForecastParams
): Promise<GetForecastResponse> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase configuration missing');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { startDate, endDate, method, horizon, provider } = params;

    // Fetch historical cost data
    let query = supabase
      .from('cost_tracking')
      .select('created_at, cost_usd')
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())
      .order('created_at', { ascending: true });

    if (provider) {
      query = query.eq('provider', provider);
    }

    const { data: costs, error } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    if (!costs || costs.length < 2) {
      return {
        success: false,
        error: 'Insufficient data for forecasting. Need at least 2 data points.',
      };
    }

    // Aggregate by date (sum costs per day)
    const dailyCosts = new Map<string, number>();

    costs.forEach((cost) => {
      const date = new Date(cost.created_at).toISOString().split('T')[0];
      const current = dailyCosts.get(date) || 0;
      dailyCosts.set(date, current + Number(cost.cost_usd));
    });

    // Convert to DataPoint array
    const dataPoints: DataPoint[] = Array.from(dailyCosts.entries())
      .map(([dateStr, cost]) => ({
        date: new Date(dateStr),
        cost,
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    // Get method recommendation if auto
    let selectedMethod = method;
    let recommendation: GetForecastResponse['recommendation'];

    if (method === 'auto') {
      const rec = recommendMethod(dataPoints);
      selectedMethod = rec.recommended;
      recommendation = {
        method: rec.recommended,
        reason: rec.reason,
        confidence: rec.confidence,
      };
    }

    // Generate forecast
    let forecastResult: ForecastResult;

    switch (selectedMethod) {
      case 'linear':
        forecastResult = linearRegressionForecast(dataPoints, horizon);
        break;

      case 'exponential':
        forecastResult = exponentialSmoothingForecast(dataPoints, horizon);
        break;

      case 'moving_average':
        forecastResult = movingAverageForecast(dataPoints, horizon, 7);
        break;

      default:
        throw new Error(`Unknown forecasting method: ${selectedMethod}`);
    }

    return {
      success: true,
      data: forecastResult,
      recommendation,
    };
  } catch (error) {
    console.error('Get forecast error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate forecast',
    };
  }
}

interface CompareMethodsParams {
  startDate: Date;
  endDate: Date;
  horizon: number;
  provider?: LLMProvider;
}

interface CompareMethodsResponse {
  success: boolean;
  data?: {
    linear: ForecastResult;
    exponential: ForecastResult;
    movingAverage: ForecastResult;
    recommendation: {
      method: 'linear' | 'exponential' | 'moving_average';
      reason: string;
      confidence: 'high' | 'medium' | 'low';
    };
  };
  error?: string;
}

/**
 * Compare all forecasting methods
 */
export async function compareForecastMethods(
  params: CompareMethodsParams
): Promise<CompareMethodsResponse> {
  try {
    // Fetch data once
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase configuration missing');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { startDate, endDate, horizon, provider } = params;

    let query = supabase
      .from('cost_tracking')
      .select('created_at, cost_usd')
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())
      .order('created_at', { ascending: true });

    if (provider) {
      query = query.eq('provider', provider);
    }

    const { data: costs, error } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    if (!costs || costs.length < 7) {
      return {
        success: false,
        error: 'Insufficient data for comparison. Need at least 7 data points.',
      };
    }

    // Aggregate by date
    const dailyCosts = new Map<string, number>();

    costs.forEach((cost) => {
      const date = new Date(cost.created_at).toISOString().split('T')[0];
      const current = dailyCosts.get(date) || 0;
      dailyCosts.set(date, current + Number(cost.cost_usd));
    });

    const dataPoints: DataPoint[] = Array.from(dailyCosts.entries())
      .map(([dateStr, cost]) => ({
        date: new Date(dateStr),
        cost,
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    // Generate all forecasts
    const linear = linearRegressionForecast(dataPoints, horizon);
    const exponential = exponentialSmoothingForecast(dataPoints, horizon);
    const movingAverage = movingAverageForecast(dataPoints, horizon, 7);

    // Get recommendation
    const rec = recommendMethod(dataPoints);
    const recommendation = {
      method: rec.recommended,
      reason: rec.reason,
      confidence: rec.confidence,
    };

    return {
      success: true,
      data: {
        linear,
        exponential,
        movingAverage,
        recommendation,
      },
    };
  } catch (error) {
    console.error('Compare methods error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to compare methods',
    };
  }
}

interface ScenarioParams {
  baseline: {
    startDate: Date;
    endDate: Date;
  };
  scenario: {
    queryVolumeMultiplier: number; // 0.5 to 3
    providerMix?: Record<LLMProvider, number>; // percentage distribution (0-100)
  };
  horizon: number;
  method: 'linear' | 'exponential' | 'moving_average';
}

interface ScenarioResponse {
  success: boolean;
  data?: {
    baseline: {
      forecast: Array<{ date: string; cost: number }>;
      totalCost: number;
    };
    scenario: {
      forecast: Array<{ date: string; cost: number }>;
      totalCost: number;
    };
    difference: {
      absolute: number;
      percentage: number;
    };
  };
  error?: string;
}

/**
 * Scenario planning: What-if analysis
 */
export async function getScenario(params: ScenarioParams): Promise<ScenarioResponse> {
  try {
    // Get baseline forecast
    const baselineForecast = await getForecast({
      startDate: params.baseline.startDate,
      endDate: params.baseline.endDate,
      method: params.method,
      horizon: params.horizon,
    });

    if (!baselineForecast.success || !baselineForecast.data) {
      throw new Error(baselineForecast.error || 'Failed to get baseline forecast');
    }

    // Apply scenario adjustments
    const volumeMultiplier = params.scenario.queryVolumeMultiplier;

    const scenarioForecast = baselineForecast.data.forecast.map((point) => ({
      date: point.date.toISOString().split('T')[0],
      cost: point.cost * volumeMultiplier,
    }));

    const baselineForecastData = baselineForecast.data.forecast.map((point) => ({
      date: point.date.toISOString().split('T')[0],
      cost: point.cost,
    }));

    const baselineTotalCost = baselineForecastData.reduce((sum, p) => sum + p.cost, 0);
    const scenarioTotalCost = scenarioForecast.reduce((sum, p) => sum + p.cost, 0);

    const difference = scenarioTotalCost - baselineTotalCost;
    const percentage = baselineTotalCost > 0
      ? (difference / baselineTotalCost) * 100
      : 0;

    return {
      success: true,
      data: {
        baseline: {
          forecast: baselineForecastData,
          totalCost: baselineTotalCost,
        },
        scenario: {
          forecast: scenarioForecast,
          totalCost: scenarioTotalCost,
        },
        difference: {
          absolute: difference,
          percentage,
        },
      },
    };
  } catch (error) {
    console.error('Get scenario error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate scenario',
    };
  }
}
