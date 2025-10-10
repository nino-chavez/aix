'use client';

export const dynamic = 'force-dynamic';


import { useState, useEffect } from 'react';
import { getBudgets, deleteBudget } from '@/app/actions/budget-management';
import type { Budget, BudgetConsumption } from '@/app/actions/budget-management';
import { BudgetCard } from '@/components/admin/budgets/BudgetCard';
import { BudgetConfigForm } from '@/components/admin/budgets/BudgetConfigForm';
import { BudgetAlertList } from '@/components/admin/budgets/BudgetAlertList';
import { Plus, AlertCircle, Loader2, RefreshCw, DollarSign } from 'lucide-react';

type BudgetWithConsumption = Budget & { consumption: BudgetConsumption };

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<BudgetWithConsumption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [showAlerts, setShowAlerts] = useState<string | null>(null);

  useEffect(() => {
    loadBudgets();
  }, []);

  const loadBudgets = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await getBudgets();
      if (result.success && result.budgets) {
        setBudgets(result.budgets);
      } else {
        setError(result.error || 'Failed to load budgets');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateBudget = () => {
    setEditingBudget(null);
    setShowCreateForm(true);
  };

  const handleEditBudget = (budget: Budget) => {
    setEditingBudget(budget);
    setShowCreateForm(true);
  };

  const handleDeleteBudget = async (budgetId: string) => {
    if (!confirm('Are you sure you want to delete this budget? This action cannot be undone.')) {
      return;
    }

    try {
      const result = await deleteBudget(budgetId);
      if (result.success) {
        await loadBudgets();
      } else {
        alert(result.error || 'Failed to delete budget');
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const handleToggleAlerts = async (budgetId: string, enabled: boolean) => {
    // TODO: Implement alert toggle via updateBudget
    console.log('Toggle alerts:', budgetId, enabled);
  };

  const handleFormSuccess = async () => {
    setShowCreateForm(false);
    setEditingBudget(null);
    await loadBudgets();
  };

  const handleFormCancel = () => {
    setShowCreateForm(false);
    setEditingBudget(null);
  };

  const toggleAlertView = (budgetId: string) => {
    setShowAlerts(showAlerts === budgetId ? null : budgetId);
  };

  const getTotalBudgeted = () => {
    return budgets.reduce((sum, b) => sum + Number(b.amountUsd), 0);
  };

  const getTotalSpent = () => {
    return budgets.reduce((sum, b) => sum + b.consumption.currentSpend, 0);
  };

  const getActiveBudgets = () => {
    return budgets.filter((b) => b.isActive).length;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-primary-main animate-spin mx-auto mb-3" />
          <p className="text-body-md text-text-secondary">Loading budgets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-xl font-bold text-text-primary">Budget Management</h1>
          <p className="text-body-md text-text-secondary mt-1">
            Configure and monitor spending limits across your organization
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={loadBudgets}
            className="px-4 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary hover:bg-background-secondary transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={handleCreateBudget}
            className="px-4 py-2 rounded-lg bg-primary-main text-white hover:bg-primary-dark transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create Budget
          </button>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 rounded-lg border border-border-subtle bg-background-primary">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-blue-50">
              <DollarSign className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-body-sm text-text-secondary">Total Budgeted</div>
          </div>
          <div className="text-heading-lg font-bold text-text-primary">
            ${getTotalBudgeted().toFixed(2)}
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border-subtle bg-background-primary">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-green-50">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div className="text-body-sm text-text-secondary">Total Spent</div>
          </div>
          <div className="text-heading-lg font-bold text-text-primary">
            ${getTotalSpent().toFixed(2)}
          </div>
        </div>

        <div className="p-6 rounded-lg border border-border-subtle bg-background-primary">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-purple-50">
              <DollarSign className="w-5 h-5 text-purple-600" />
            </div>
            <div className="text-body-sm text-text-secondary">Active Budgets</div>
          </div>
          <div className="text-heading-lg font-bold text-text-primary">{getActiveBudgets()}</div>
        </div>
      </div>

      {/* Create/Edit Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-background-primary rounded-lg shadow-xl">
            <div className="p-6">
              <BudgetConfigForm
                budget={editingBudget || undefined}
                onSuccess={handleFormSuccess}
                onCancel={handleFormCancel}
              />
            </div>
          </div>
        </div>
      )}

      {/* Budget List */}
      {budgets.length === 0 ? (
        <div className="flex items-center justify-center h-96">
          <div className="text-center max-w-md">
            <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-heading-sm font-semibold text-text-primary mb-2">
              No Budgets Yet
            </h3>
            <p className="text-body-md text-text-secondary mb-6">
              Create your first budget to start monitoring and controlling costs across your
              organization, workspaces, users, or providers.
            </p>
            <button
              onClick={handleCreateBudget}
              className="px-6 py-3 rounded-lg bg-primary-main text-white hover:bg-primary-dark transition-colors flex items-center gap-2 mx-auto"
            >
              <Plus className="w-5 h-5" />
              Create Your First Budget
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {budgets.map((budget) => (
            <div key={budget.id} className="space-y-4">
              <BudgetCard
                budget={budget}
                onEdit={handleEditBudget}
                onDelete={handleDeleteBudget}
                onToggleAlerts={handleToggleAlerts}
              />

              {/* Alert History Toggle */}
              <button
                onClick={() => toggleAlertView(budget.id)}
                className="w-full px-4 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary hover:bg-background-secondary transition-colors text-body-sm"
              >
                {showAlerts === budget.id ? 'Hide Alert History' : 'Show Alert History'}
              </button>

              {/* Alert History */}
              {showAlerts === budget.id && (
                <div className="p-6 rounded-lg border border-border-subtle bg-background-primary">
                  <BudgetAlertList budgetId={budget.id} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
