'use client';

import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, TrendingDown, Sliders } from 'lucide-react';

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

interface ScenarioComparisonProps {
  data: ScenarioData | null;
  onRunScenario: (params: {
    queryVolumeMultiplier: number;
    providerMix?: Record<string, number>;
  }) => void;
  isLoading?: boolean;
}

export function ScenarioComparison({
  data,
  onRunScenario,
  isLoading = false,
}: ScenarioComparisonProps) {
  const [volumeMultiplier, setVolumeMultiplier] = useState(1.0);

  const handleRunScenario = () => {
    onRunScenario({
      queryVolumeMultiplier: volumeMultiplier,
    });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const chartData = data
    ? data.baseline.forecast.map((baselinePoint, idx) => ({
        date: baselinePoint.date,
        baseline: baselinePoint.cost,
        scenario: data.scenario.forecast[idx]?.cost || 0,
      }))
    : [];

  const isIncrease = data && data.difference.percentage > 0;
  const isDecrease = data && data.difference.percentage < 0;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-heading-sm font-semibold text-text-primary">
          Scenario Planning: What-If Analysis
        </h3>
        <p className="text-body-sm text-text-secondary mt-1">
          Compare baseline forecast with adjusted scenarios
        </p>
      </div>

      {/* Scenario Controls */}
      <div className="p-6 rounded-lg border border-border-subtle bg-background-primary">
        <div className="flex items-center gap-3 mb-4">
          <Sliders className="w-5 h-5 text-primary-main" />
          <h4 className="text-body-md font-semibold text-text-primary">
            Scenario Parameters
          </h4>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-body-sm font-medium text-text-primary mb-2">
              Query Volume Multiplier: {volumeMultiplier.toFixed(1)}x
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                value={volumeMultiplier}
                onChange={(e) => setVolumeMultiplier(parseFloat(e.target.value))}
                className="flex-1 h-2 bg-background-secondary rounded-lg appearance-none cursor-pointer slider-thumb:bg-primary-main"
              />
              <button
                onClick={handleRunScenario}
                disabled={isLoading}
                className="px-4 py-2 bg-primary-main text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? 'Running...' : 'Run Scenario'}
              </button>
            </div>
            <p className="text-body-xs text-text-secondary mt-2">
              {volumeMultiplier < 1 && 'Simulate reduced query volume'}
              {volumeMultiplier === 1 && 'Current volume (baseline)'}
              {volumeMultiplier > 1 && 'Simulate increased query volume'}
            </p>
          </div>
        </div>
      </div>

      {/* Results */}
      {data && (
        <>
          {/* Comparison Chart */}
          <div className="p-6 rounded-lg border border-border-subtle bg-background-primary">
            <h4 className="text-body-md font-semibold text-text-primary mb-4">
              Cost Comparison
            </h4>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                  stroke="#6b7280"
                  style={{ fontSize: '12px' }}
                />
                <YAxis
                  tickFormatter={(value) => `$${value.toFixed(2)}`}
                  stroke="#6b7280"
                  style={{ fontSize: '12px' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '12px',
                  }}
                  labelStyle={{ color: '#f3f4f6', marginBottom: '8px' }}
                  itemStyle={{ color: '#f3f4f6' }}
                  formatter={(value: number) => formatCurrency(value)}
                  labelFormatter={formatDate}
                />
                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                <Line
                  type="monotone"
                  dataKey="baseline"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 4, fill: '#10b981' }}
                  name="Baseline"
                />
                <Line
                  type="monotone"
                  dataKey="scenario"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ r: 4, fill: '#3b82f6' }}
                  name="Scenario"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Impact Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg border border-border-subtle bg-background-primary">
              <div className="text-body-xs text-text-secondary uppercase tracking-wide mb-2">
                Baseline Total
              </div>
              <div className="text-heading-lg font-bold text-text-primary">
                {formatCurrency(data.baseline.totalCost)}
              </div>
            </div>

            <div className="p-4 rounded-lg border border-border-subtle bg-background-primary">
              <div className="text-body-xs text-text-secondary uppercase tracking-wide mb-2">
                Scenario Total
              </div>
              <div className="text-heading-lg font-bold text-text-primary">
                {formatCurrency(data.scenario.totalCost)}
              </div>
            </div>

            <div
              className={`p-4 rounded-lg border ${
                isIncrease
                  ? 'border-red-200 bg-red-50'
                  : isDecrease
                  ? 'border-green-200 bg-green-50'
                  : 'border-border-subtle bg-background-primary'
              }`}
            >
              <div
                className={`text-body-xs uppercase tracking-wide mb-2 ${
                  isIncrease
                    ? 'text-red-600'
                    : isDecrease
                    ? 'text-green-600'
                    : 'text-text-secondary'
                }`}
              >
                Cost Impact
              </div>
              <div className="flex items-center gap-2">
                {isIncrease && <TrendingUp className="w-5 h-5 text-red-600" />}
                {isDecrease && <TrendingDown className="w-5 h-5 text-green-600" />}
                <div
                  className={`text-heading-lg font-bold ${
                    isIncrease
                      ? 'text-red-600'
                      : isDecrease
                      ? 'text-green-600'
                      : 'text-text-primary'
                  }`}
                >
                  {data.difference.percentage > 0 ? '+' : ''}
                  {data.difference.percentage.toFixed(1)}%
                </div>
              </div>
              <p className="text-body-xs text-text-secondary mt-2">
                {formatCurrency(Math.abs(data.difference.absolute))}{' '}
                {isIncrease ? 'increase' : isDecrease ? 'decrease' : 'no change'}
              </p>
            </div>
          </div>

          {/* Recommendations */}
          <div className="p-4 rounded-lg bg-background-secondary border border-border-subtle">
            <h4 className="text-body-md font-semibold text-text-primary mb-2">
              Scenario Insights
            </h4>
            <p className="text-body-sm text-text-secondary">
              {isIncrease &&
                `Increasing query volume to ${volumeMultiplier.toFixed(
                  1
                )}x would result in ${formatCurrency(
                  data.difference.absolute
                )} additional costs. Consider implementing cost optimization strategies if this scenario is likely.`}
              {isDecrease &&
                `Reducing query volume to ${volumeMultiplier.toFixed(
                  1
                )}x would save ${formatCurrency(
                  Math.abs(data.difference.absolute)
                )}. This could be achieved through query caching or request batching.`}
              {!isIncrease &&
                !isDecrease &&
                'This scenario matches your baseline. Adjust the parameters to explore different possibilities.'}
            </p>
          </div>
        </>
      )}

      {!data && !isLoading && (
        <div className="p-8 text-center text-text-secondary">
          <Sliders className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-body-md">Adjust parameters and run scenario to see comparison</p>
        </div>
      )}
    </div>
  );
}
