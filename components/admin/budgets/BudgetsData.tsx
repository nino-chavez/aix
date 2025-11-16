/**
 * Budgets Data Component
 * Server component that loads budgets data
 * Used with Suspense boundary for progressive loading
 */

import { Suspense } from 'react';
import { getBudgets } from '@/app/actions/budget-management';
import type { Budget, BudgetConsumption } from '@/app/actions/budget-management';
import { BudgetsClientWrapper } from './BudgetsClientWrapper';
import { AlertCircle } from 'lucide-react';

type BudgetWithConsumption = Budget & { consumption: BudgetConsumption };

async function BudgetsDataLoader() {
  const result = await getBudgets();

  if (!result.success || !result.budgets) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 backdrop-blur-sm">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="h-5 w-5 text-red-400" />
          <h3 className="text-lg font-semibold text-red-400">Error Loading Budgets</h3>
        </div>
        <p className="text-sm text-red-200">{result.error || 'Failed to load budgets'}</p>
      </div>
    );
  }

  return <BudgetsClientWrapper initialBudgets={result.budgets} />;
}

function BudgetsSkeleton() {
  return (
    <>
      {/* Summary Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="p-6 rounded-lg border border-border-subtle bg-background-primary animate-pulse"
          >
            <div className="h-4 w-32 bg-muted/50 rounded mb-2" />
            <div className="h-8 w-24 bg-muted/50 rounded" />
          </div>
        ))}
      </div>

      {/* Budget Cards Skeleton */}
      <div className="space-y-6">
        {[...Array(2)].map((_, i) => (
          <div
            key={i}
            className="p-6 rounded-lg border border-border-subtle bg-background-primary animate-pulse h-64"
          />
        ))}
      </div>
    </>
  );
}

export function BudgetsData() {
  return (
    <Suspense fallback={<BudgetsSkeleton />}>
      <BudgetsDataLoader />
    </Suspense>
  );
}

