'use client';

import { useState, useEffect } from 'react';
import { getBudgetAlerts } from '@/app/actions/budget-management';
import { AlertCircle, CheckCircle, Clock, Mail, MessageSquare, XCircle } from 'lucide-react';

interface BudgetAlert {
  id: string;
  threshold: number;
  currentSpend: number;
  budgetAmount: number;
  percentageConsumed: number;
  status: string;
  channelsSent: string[];
  createdAt: string;
}

interface BudgetAlertListProps {
  budgetId: string;
}

export function BudgetAlertList({ budgetId }: BudgetAlertListProps) {
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAlerts();
  }, [budgetId]);

  const loadAlerts = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await getBudgetAlerts(budgetId);
      if (result.success && result.alerts) {
        setAlerts(result.alerts);
      } else {
        setError(result.error || 'Failed to load alerts');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const getThresholdColor = (threshold: number) => {
    switch (threshold) {
      case 50:
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 80:
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 90:
        return 'text-red-600 bg-red-50 border-red-200';
      case 100:
        return 'text-red-700 bg-red-100 border-red-300';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getThresholdIcon = (threshold: number) => {
    switch (threshold) {
      case 50:
        return '⚠️';
      case 80:
        return '🚨';
      case 90:
        return '🔴';
      case 100:
        return '❌';
      default:
        return '📊';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'sent':
        return 'Sent';
      case 'pending':
        return 'Pending';
      case 'failed':
        return 'Failed';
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-center">
          <Clock className="w-8 h-8 text-primary-main animate-spin mx-auto mb-3" />
          <p className="text-body-md text-text-secondary">Loading alerts...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-lg border border-red-200 bg-red-50">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-body-md font-semibold text-red-900">Error</h4>
            <p className="text-body-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-center max-w-md">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-heading-sm font-semibold text-text-primary mb-2">
            No Alerts Yet
          </h3>
          <p className="text-body-md text-text-secondary">
            No budget alerts have been triggered for this budget. Alerts will appear here when
            thresholds are crossed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-heading-md font-semibold text-text-primary">Alert History</h3>
        <span className="text-body-sm text-text-secondary">
          {alerts.length} {alerts.length === 1 ? 'alert' : 'alerts'}
        </span>
      </div>

      <div className="space-y-3">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`p-4 rounded-lg border ${
              alert.status === 'failed' ? 'border-red-200 bg-red-50' : 'border-border-subtle bg-background-primary'
            }`}
          >
            {/* Alert Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{getThresholdIcon(alert.threshold)}</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium border ${getThresholdColor(
                        alert.threshold
                      )}`}
                    >
                      {alert.threshold}% Threshold
                    </span>
                    <div className="flex items-center gap-1.5">
                      {getStatusIcon(alert.status)}
                      <span className="text-body-sm font-medium text-text-primary">
                        {getStatusText(alert.status)}
                      </span>
                    </div>
                  </div>
                  <div className="text-body-xs text-text-secondary mt-1">
                    {formatDate(alert.createdAt)}
                  </div>
                </div>
              </div>
            </div>

            {/* Alert Details */}
            <div className="grid grid-cols-3 gap-4 mb-3">
              <div>
                <div className="text-body-xs text-text-secondary">Current Spend</div>
                <div className="text-body-md font-semibold text-text-primary">
                  {formatCurrency(alert.currentSpend)}
                </div>
              </div>
              <div>
                <div className="text-body-xs text-text-secondary">Budget Amount</div>
                <div className="text-body-md font-semibold text-text-primary">
                  {formatCurrency(alert.budgetAmount)}
                </div>
              </div>
              <div>
                <div className="text-body-xs text-text-secondary">Consumed</div>
                <div className="text-body-md font-semibold text-text-primary">
                  {alert.percentageConsumed.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Channels Sent */}
            {alert.status === 'sent' && alert.channelsSent.length > 0 && (
              <div className="flex items-center gap-4 pt-3 border-t border-border-subtle">
                <span className="text-body-xs text-text-secondary">Sent via:</span>
                <div className="flex gap-2">
                  {alert.channelsSent.includes('email') && (
                    <div className="flex items-center gap-1 px-2 py-1 rounded bg-blue-50 border border-blue-200">
                      <Mail className="w-3 h-3 text-blue-600" />
                      <span className="text-body-xs text-blue-700">Email</span>
                    </div>
                  )}
                  {alert.channelsSent.includes('slack') && (
                    <div className="flex items-center gap-1 px-2 py-1 rounded bg-purple-50 border border-purple-200">
                      <MessageSquare className="w-3 h-3 text-purple-600" />
                      <span className="text-body-xs text-purple-700">Slack</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Timeline indicator */}
      {alerts.length > 1 && (
        <div className="text-center py-2">
          <div className="text-body-xs text-text-secondary">Showing {alerts.length} alerts</div>
        </div>
      )}
    </div>
  );
}
