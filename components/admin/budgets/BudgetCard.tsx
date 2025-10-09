'use client';

import { useState } from 'react';
import { BudgetMeter } from './BudgetMeter';
import { MoreVertical, Edit, Trash2, Bell, BellOff, Shield, ShieldOff } from 'lucide-react';
import type { Budget, BudgetConsumption } from '@/app/actions/budget-management';

interface BudgetCardProps {
  budget: Budget & { consumption: BudgetConsumption };
  onEdit?: (budget: Budget) => void;
  onDelete?: (budgetId: string) => void;
  onToggleAlerts?: (budgetId: string, enabled: boolean) => void;
}

export function BudgetCard({ budget, onEdit, onDelete, onToggleAlerts }: BudgetCardProps) {
  const [showMenu, setShowMenu] = useState(false);

  const getScopeLabel = () => {
    switch (budget.scope) {
      case 'organization':
        return '🏢 Organization';
      case 'workspace':
        return '📁 Workspace';
      case 'user':
        return '👤 User';
      case 'provider':
        return `🤖 ${budget.provider?.charAt(0).toUpperCase()}${budget.provider?.slice(1)}`;
      default:
        return budget.scope;
    }
  };

  const getEnforcementBadge = () => {
    if (budget.enforcementMode === 'hard') {
      return (
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-700 text-xs font-medium">
          <Shield className="w-3 h-3" />
          Hard Limit
        </div>
      );
    }
    return (
      <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">
        <ShieldOff className="w-3 h-3" />
        Soft Limit
      </div>
    );
  };

  const getAlertThresholds = () => {
    const thresholds: number[] = [];
    if (budget.alertAt50) thresholds.push(50);
    if (budget.alertAt80) thresholds.push(80);
    if (budget.alertAt90) thresholds.push(90);
    if (budget.alertAt100) thresholds.push(100);
    return thresholds;
  };

  const calculateBurnRate = () => {
    const now = new Date();
    const periodStart = new Date(budget.consumption.periodStart);
    const daysElapsed = Math.ceil(
      (now.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysElapsed > 0 ? budget.consumption.currentSpend / daysElapsed : 0;
  };

  const calculateDaysRemaining = () => {
    const now = new Date();
    const periodEnd = new Date(budget.consumption.periodEnd);
    return Math.ceil((periodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="p-6 rounded-lg border border-border-subtle bg-background-primary hover:border-border-strong transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-heading-sm font-semibold text-text-primary">
              {getScopeLabel()}
            </h3>
            {getEnforcementBadge()}
          </div>
          <div className="flex items-center gap-3 text-body-sm text-text-secondary">
            <span className="capitalize">{budget.period} budget</span>
            {budget.emailAlerts && (
              <div className="flex items-center gap-1">
                <Bell className="w-3 h-3" />
                Email
              </div>
            )}
            {budget.slackAlerts && (
              <div className="flex items-center gap-1">
                <Bell className="w-3 h-3" />
                Slack
              </div>
            )}
          </div>
        </div>

        {/* Actions menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 hover:bg-background-secondary rounded-lg transition-colors"
          >
            <MoreVertical className="w-4 h-4 text-text-secondary" />
          </button>

          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowMenu(false)}
              />
              <div className="absolute right-0 top-full mt-1 w-48 bg-background-primary border border-border-subtle rounded-lg shadow-lg z-20">
                <div className="py-1">
                  {onEdit && (
                    <button
                      onClick={() => {
                        onEdit(budget);
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-body-sm text-text-primary hover:bg-background-secondary flex items-center gap-2"
                    >
                      <Edit className="w-4 h-4" />
                      Edit Budget
                    </button>
                  )}
                  {onToggleAlerts && (
                    <button
                      onClick={() => {
                        onToggleAlerts(budget.id, !budget.emailAlerts);
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-body-sm text-text-primary hover:bg-background-secondary flex items-center gap-2"
                    >
                      {budget.emailAlerts ? (
                        <>
                          <BellOff className="w-4 h-4" />
                          Disable Alerts
                        </>
                      ) : (
                        <>
                          <Bell className="w-4 h-4" />
                          Enable Alerts
                        </>
                      )}
                    </button>
                  )}
                  {onDelete && (
                    <>
                      <div className="my-1 border-t border-border-subtle" />
                      <button
                        onClick={() => {
                          onDelete(budget.id);
                          setShowMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-body-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete Budget
                      </button>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Budget meter */}
      <BudgetMeter
        currentSpend={budget.consumption.currentSpend}
        budgetAmount={budget.consumption.budgetAmount}
        percentageConsumed={budget.consumption.percentageConsumed}
        status={budget.consumption.status}
        period={budget.period}
        daysRemaining={calculateDaysRemaining()}
        burnRate={calculateBurnRate()}
      />

      {/* Alert thresholds */}
      <div className="mt-4 pt-4 border-t border-border-subtle">
        <div className="flex items-center justify-between">
          <span className="text-body-xs text-text-secondary">Alert thresholds:</span>
          <div className="flex gap-1">
            {getAlertThresholds().map((threshold) => (
              <span
                key={threshold}
                className={`px-2 py-0.5 rounded text-xs font-medium ${
                  budget.consumption.percentageConsumed >= threshold
                    ? 'bg-red-100 text-red-700'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {threshold}%
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
