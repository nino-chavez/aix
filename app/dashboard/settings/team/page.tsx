import { Card } from '@/components/ui/card';

export const metadata = {
  title: 'Team Settings | AEO/GEO Analytics',
  description: 'Manage team members and invitations',
};

export default function TeamSettingsPage() {
  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-2">Team Members</h2>
          <p className="text-muted-foreground">
            Manage your organization&apos;s team members and send invitations
          </p>
        </div>

        <div className="text-center py-12 text-muted-foreground">
          <p className="text-lg mb-2">Team management coming soon</p>
          <p className="text-sm">
            View members, send invites, and manage roles
          </p>
        </div>
      </Card>
    </div>
  );
}
