'use client';

import { useState, useEffect, useCallback } from 'react';
import { getForecast, getScenario } from '@/app/actions/cost-forecasting';
import { ForecastChart } from './ForecastChart';
import { ForecastMethodSelector } from './ForecastMethodSelector';
import { AccuracyMetrics } from './AccuracyMetrics';
import { ScenarioComparison } from './ScenarioComparison';
import type { ForecastResult } from '@/lib/utils/cost-forecaster';
import { AlertCircle, Loader2 } from 'lucide-react';

interface ForecastTabContentProps {
  startDate: Date;
  endDate: Date;
  historicalData: Array<{ date: string; cost: number }>;
}

type ForecastMethod = 'linear' | 'exponential' | 'moving_average' | 'auto';

interface Recommendation {
  method: 'linear' | 'exponential' | 'moving_average';
  reason: string;
  confidence: 'high' | 'medium' | 'low';
}

interface ScenarioData {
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
}

export function ForecastTabContent({
  startDate,
  endDate,
  historicalData,
}: ForecastTabContentProps) {
  const [method, setMethod] = useState<ForecastMethod>('auto');
  const [horizon, setHorizon] = useState(30); // 30 days forecast
  const [forecastData, setForecastData] = useState<ForecastResult | null>(null);
  const [scenarioData, setScenarioData] = useState<ScenarioData | null>(null);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isScenarioLoading, setIsScenarioLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadForecast = useCallback(async () => {
    if (historicalData.length < 2) {
      setError('Insufficient data for forecasting. Need at least 2 days of historical costs.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await getForecast({
        startDate,
        endDate,
        method,
        horizon,
      });

      if (result.success && result.data) {
        setForecastData(result.data);
        if (result.recommendation) {
          setRecommendation(result.recommendation);
        }
      } else {
        setError(result.error || 'Failed to generate forecast');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  }, [startDate, endDate, method, horizon, historicalData.length]);

  // Load forecast when method or horizon changes
  useEffect(() => {
    loadForecast();
  }, [loadForecast]);

  const handleRunScenario = async (params: {
    queryVolumeMultiplier: number;
    providerMix?: Record<string, number>;
  }) => {
    setIsScenarioLoading(true);

    try {
      // Determine actual method to use (resolve 'auto' to recommended method)
      const actualMethod: 'linear' | 'exponential' | 'moving_average' =
        method === 'auto' && recommendation ? recommendation.method : (method as 'linear' | 'exponential' | 'moving_average');

      const result = await getScenario({
        baseline: { startDate, endDate },
        scenario: params,
        horizon,
        method: actualMethod,
      });

      if (result.success && result.data) {
        setScenarioData(result.data);
      } else {
        setError(result.error || 'Failed to run scenario');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsScenarioLoading(false);
    }
  };

  if (historicalData.length < 2) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <h3 className="text-heading-sm font-semibold text-text-primary mb-2">
            Insufficient Data
          </h3>
          <p className="text-body-md text-text-secondary">
            Cost forecasting requires at least 2 days of historical data. Execute some queries
            first, then return here to view cost projections.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Forecast Configuration */}
      <div className="space-y-4">
        <div>
          <h3 className="text-heading-md font-semibold text-text-primary">
            Forecast Configuration
          </h3>
          <p className="text-body-sm text-text-secondary mt-1">
            Select forecasting method and projection period
          </p>
        </div>

        <ForecastMethodSelector
          selected={method}
          onSelect={(m) => setMethod(m)}
          recommendation={recommendation || undefined}
        />

        {/* Horizon Selector */}
        <div className="flex items-center gap-4 p-4 rounded-lg border border-border-subtle bg-background-primary">
          <div className="flex-1">
            <label className="block text-body-sm font-medium text-text-primary mb-2">
              Forecast Horizon: {horizon} days
            </label>
            <input
              type="range"
              min="7"
              max="90"
              step="1"
              value={horizon}
              onChange={(e) => setHorizon(parseInt(e.target.value))}
              className="w-full h-2 bg-background-secondary rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-body-xs text-text-secondary mt-1">
              <span>7 days</span>
              <span>90 days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-lg border border-red-200 bg-red-50">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-body-md font-semibold text-red-900">Error</h4>
              <p className="text-body-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="w-8 h-8 text-primary-main animate-spin mx-auto mb-3" />
            <p className="text-body-md text-text-secondary">Generating forecast...</p>
          </div>
        </div>
      )}

      {/* Forecast Results */}
      {!isLoading && forecastData && (
        <>
          {/* Main Forecast Chart */}
          <div className="p-6 rounded-lg border border-border-subtle bg-background-primary">
            <ForecastChart
              historicalData={historicalData}
              forecastData={forecastData}
              method={(method === 'auto' && recommendation ? recommendation.method : method) as 'linear' | 'exponential' | 'moving_average'}
            />
          </div>

          {/* Accuracy Metrics */}
          <AccuracyMetrics
            metrics={forecastData.metrics}
            method={(method === 'auto' && recommendation ? recommendation.method : method) as 'linear' | 'exponential' | 'moving_average'}
          />

          {/* Scenario Planning */}
          <div className="p-6 rounded-lg border border-border-subtle bg-background-primary">
            <ScenarioComparison
              data={scenarioData}
              onRunScenario={handleRunScenario}
              isLoading={isScenarioLoading}
            />
          </div>
        </>
      )}
    </div>
  );
}
