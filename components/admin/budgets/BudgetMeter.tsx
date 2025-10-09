'use client';

import { TrendingUp, TrendingDown, AlertCircle, CheckCircle } from 'lucide-react';

interface BudgetMeterProps {
  currentSpend: number;
  budgetAmount: number;
  percentageConsumed: number;
  status: 'ok' | 'caution' | 'warning' | 'exceeded';
  period: string;
  daysRemaining?: number;
  burnRate?: number;
}

export function BudgetMeter({
  currentSpend,
  budgetAmount,
  percentageConsumed,
  status,
  period,
  daysRemaining,
  burnRate,
}: BudgetMeterProps) {
  const getStatusColor = () => {
    switch (status) {
      case 'ok':
        return 'from-green-500 to-green-600';
      case 'caution':
        return 'from-yellow-500 to-orange-500';
      case 'warning':
        return 'from-orange-500 to-red-500';
      case 'exceeded':
        return 'from-red-500 to-red-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'ok':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'caution':
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-orange-600" />;
      case 'exceeded':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'ok':
        return 'On track';
      case 'caution':
        return 'Approaching limit';
      case 'warning':
        return 'Near limit';
      case 'exceeded':
        return 'Exceeded';
      default:
        return 'Unknown';
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const remaining = budgetAmount - currentSpend;
  const isOverBudget = remaining < 0;

  return (
    <div className="space-y-4">
      {/* Header with status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <span className="text-body-md font-semibold text-text-primary">
            {getStatusText()}
          </span>
        </div>
        <div className="text-right">
          <div className="text-heading-sm font-bold text-text-primary">
            {formatCurrency(currentSpend)}
          </div>
          <div className="text-body-xs text-text-secondary">
            of {formatCurrency(budgetAmount)}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative h-6 bg-background-secondary rounded-full overflow-hidden">
        <div
          className={`absolute h-full bg-gradient-to-r ${getStatusColor()} transition-all duration-500`}
          style={{ width: `${Math.min(percentageConsumed, 100)}%` }}
        />
        {percentageConsumed > 100 && (
          <div
            className="absolute h-full bg-red-600 opacity-30 animate-pulse"
            style={{ width: '100%' }}
          />
        )}
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-3 gap-4 pt-2">
        <div>
          <div className="text-body-xs text-text-secondary">Consumed</div>
          <div className="text-body-md font-semibold text-text-primary">
            {percentageConsumed.toFixed(1)}%
          </div>
        </div>
        <div>
          <div className="text-body-xs text-text-secondary">
            {isOverBudget ? 'Over Budget' : 'Remaining'}
          </div>
          <div
            className={`text-body-md font-semibold ${
              isOverBudget ? 'text-red-600' : 'text-text-primary'
            }`}
          >
            {formatCurrency(Math.abs(remaining))}
          </div>
        </div>
        <div>
          <div className="text-body-xs text-text-secondary">Period</div>
          <div className="text-body-md font-semibold text-text-primary capitalize">
            {period}
          </div>
        </div>
      </div>

      {/* Additional metrics */}
      {(daysRemaining !== undefined || burnRate !== undefined) && (
        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border-subtle">
          {daysRemaining !== undefined && (
            <div className="flex items-center gap-2">
              <div className="text-body-xs text-text-secondary">Days Left:</div>
              <div className="text-body-sm font-medium text-text-primary">
                {daysRemaining}
              </div>
            </div>
          )}
          {burnRate !== undefined && (
            <div className="flex items-center gap-2">
              <div className="text-body-xs text-text-secondary">Burn Rate:</div>
              <div className="text-body-sm font-medium text-text-primary">
                {formatCurrency(burnRate)}/day
              </div>
            </div>
          )}
        </div>
      )}

      {/* Projection warning */}
      {burnRate !== undefined && daysRemaining !== undefined && daysRemaining > 0 && (
        <div className="pt-2">
          {(() => {
            const projectedSpend = currentSpend + burnRate * daysRemaining;
            const willExceed = projectedSpend > budgetAmount;
            const projectedOverage = projectedSpend - budgetAmount;

            if (willExceed && projectedOverage > 0) {
              return (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-orange-50 border border-orange-200">
                  <TrendingUp className="w-4 h-4 text-orange-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-body-sm text-orange-900">
                      At current burn rate, you&apos;ll exceed budget by{' '}
                      <span className="font-semibold">{formatCurrency(projectedOverage)}</span>
                    </p>
                  </div>
                </div>
              );
            }

            if (!willExceed && remaining > 0) {
              return (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-green-50 border border-green-200">
                  <TrendingDown className="w-4 h-4 text-green-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-body-sm text-green-900">
                      On track to stay within budget with{' '}
                      <span className="font-semibold">
                        {formatCurrency(budgetAmount - projectedSpend)}
                      </span>{' '}
                      remaining
                    </p>
                  </div>
                </div>
              );
            }

            return null;
          })()}
        </div>
      )}
    </div>
  );
}
