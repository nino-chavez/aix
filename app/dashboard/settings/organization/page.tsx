import { getCurrentOrganization } from '@/app/actions/organizations';
import { OrganizationForm } from '@/components/settings/OrganizationForm';
import { Card } from '@/components/ui/card';

export const metadata = {
  title: 'Organization Settings | AEO/GEO Analytics',
  description: 'Manage your organization profile and preferences',
};

export const dynamic = 'force-dynamic';

export default async function OrganizationSettingsPage() {
  const { data: organization, error } = await getCurrentOrganization();

  if (error || !organization) {
    return (
      <Card className="p-6">
        <div className="text-center">
          <h2 className="text-lg font-semibold mb-2">Error Loading Organization</h2>
          <p className="text-muted-foreground">{error || 'Organization not found'}</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-2">Organization Profile</h2>
          <p className="text-muted-foreground">
            Manage your organization&apos;s basic information and settings
          </p>
        </div>

        <OrganizationForm organization={organization} />
      </Card>

      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold mb-2">Organization ID</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Your unique organization identifier. This cannot be changed.
          </p>
          <code className="px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded text-sm font-mono">
            {organization.id}
          </code>
        </div>
      </Card>

      <Card className="p-6 border-red-200 dark:border-red-800">
        <div>
          <h3 className="text-lg font-semibold mb-2 text-red-600 dark:text-red-400">
            Danger Zone
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Irreversible actions that affect your organization and all its data.
          </p>
          <button
            disabled
            className="px-4 py-2 bg-red-600 text-white rounded-md opacity-50 cursor-not-allowed"
          >
            Delete Organization (Coming Soon)
          </button>
        </div>
      </Card>
    </div>
  );
}
