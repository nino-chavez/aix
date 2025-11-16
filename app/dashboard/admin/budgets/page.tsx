export const dynamic = 'force-dynamic';

import { BudgetsData } from '@/components/admin/budgets/BudgetsData';

export default function BudgetsPage() {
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
      </div>

      {/* Budgets Content - Loaded with Suspense for progressive rendering */}
      <BudgetsData />
    </div>
  );
}
