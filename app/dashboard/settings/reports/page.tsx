import { Suspense } from 'react';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { getScheduledReports } from '@/app/actions/scheduled-reports';
import { ScheduledReportsList } from '@/components/scheduled-reports/scheduled-reports-list';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Plus } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ScheduledReportsPage() {
  const { orgId } = await getUserOrgContext();

  if (!orgId) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">No organization found.</p>
      </div>
    );
  }

  const result = await getScheduledReports(orgId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Scheduled Reports</h1>
          <p className="text-muted-foreground mt-2">
            Automate report generation and email delivery on a schedule
          </p>
        </div>
        <Link href="/dashboard/settings/reports/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Report
          </Button>
        </Link>
      </div>

      {/* Reports List */}
      <Suspense fallback={<div className="text-muted-foreground">Loading reports...</div>}>
        {result.success && result.reports ? (
          <ScheduledReportsList reports={result.reports} />
        ) : (
          <div className="text-destructive">
            Error loading reports: {result.error || 'Unknown error'}
          </div>
        )}
      </Suspense>
    </div>
  );
}
