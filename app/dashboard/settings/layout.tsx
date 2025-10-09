import { SettingsNav } from '@/components/settings/SettingsNav';

export const metadata = {
  title: 'Settings | AEO/GEO Analytics',
  description: 'Manage your organization settings and preferences',
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Manage your organization settings and preferences
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Sidebar Navigation */}
        <nav className="md:col-span-1">
          <SettingsNav />
        </nav>

        {/* Main Content */}
        <div className="md:col-span-3">{children}</div>
      </div>
    </div>
  );
}
