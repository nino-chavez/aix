import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { SearchConsoleSettings } from '@/components/settings/SearchConsoleSettings';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';

export const metadata = {
  title: 'Search Console | AIQ Settings',
  description: 'Configure Google Search Console integration',
};

export const dynamic = 'force-dynamic';

export default async function SearchConsoleSettingsPage() {
  const { role } = await getUserOrgContext();
  const canManage = role === 'admin' || role === 'owner';

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <Breadcrumbs items={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Settings', href: '/dashboard/settings' },
        { label: 'Search Console' }
      ]} />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Google Search Console</h1>
        <p className="mt-2 text-sm text-white/70">
          Connect your Google Search Console account to fetch real search query data
        </p>
        {!canManage && (
          <p className="text-sm text-orange-400 mt-2">
            Only administrators can manage Search Console integration
          </p>
        )}
      </div>

      {/* Settings Component */}
      <SearchConsoleSettings />
    </div>
  );
}

