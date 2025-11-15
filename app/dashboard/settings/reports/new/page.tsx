import { Suspense } from 'react';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { getReportTemplates } from '@/app/actions/scheduled-reports';
import { NewReportForm } from '@/components/scheduled-reports/new-report-form';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function NewReportPage() {
  const { orgId, userId } = await getUserOrgContext();

  if (!orgId || !userId) {
    return (
      <div className="p-8">
        <p className="text-muted-foreground">No organization or user found.</p>
      </div>
    );
  }

  const templatesResult = await getReportTemplates();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/settings/reports">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Create Scheduled Report</h1>
          <p className="text-muted-foreground mt-2">
            Configure automated report generation and email delivery
          </p>
        </div>
      </div>

      {/* Form */}
      <Suspense fallback={<div className="text-muted-foreground">Loading form...</div>}>
        {templatesResult.success && templatesResult.templates ? (
          <NewReportForm
            orgId={orgId}
            userId={userId}
            templates={templatesResult.templates}
          />
        ) : (
          <div className="text-destructive">
            Error loading templates: {templatesResult.error || 'Unknown error'}
          </div>
        )}
      </Suspense>
    </div>
  );
}
