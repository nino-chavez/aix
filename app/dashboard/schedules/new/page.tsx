/**
 * New Schedule Page
 * Create a new scheduled query execution
 */

export const dynamic = 'force-dynamic';

import { CreateScheduleForm } from '@/components/dashboard/schedules/CreateScheduleForm';
import { validateApiKeys } from '@/app/actions/queries';

export const metadata = {
  title: 'New Schedule | AIQ',
  description: 'Create a new scheduled query execution',
};

export default async function NewSchedulePage() {
  const apiKeysResult = await validateApiKeys();
  const availableProviders = apiKeysResult.success && apiKeysResult.data
    ? apiKeysResult.data.availableProviders
    : [];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">New Schedule</h1>
        <p className="text-white/70 mt-2">
          Schedule recurring query executions to run automatically
        </p>
      </div>

      <CreateScheduleForm availableProviders={availableProviders} />
    </div>
  );
}

