import { getTeamMembers, getPendingInvites } from '@/app/actions/team';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { TeamMemberList } from '@/components/settings/TeamMemberList';
import { PendingInvitesList } from '@/components/settings/PendingInvitesList';
import { InviteUserButton } from '@/components/settings/InviteUserButton';
import { Card } from '@/components/ui/card';

export const metadata = {
  title: 'Team Settings | AEO/GEO Analytics',
  description: 'Manage team members and invitations',
};

export const dynamic = 'force-dynamic';

export default async function TeamSettingsPage() {
  const [
    { data: members, error: membersError },
    { data: invites, error: invitesError },
    { role: currentUserRole }
  ] = await Promise.all([
    getTeamMembers(),
    getPendingInvites(),
    getUserOrgContext()
  ]);

  const isAdmin = currentUserRole === 'admin';

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-6 flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold mb-2">Team Members</h2>
            <p className="text-muted-foreground">
              Manage your organization&apos;s team members and roles
            </p>
          </div>
          {isAdmin && <InviteUserButton />}
        </div>

        {membersError ? (
          <div className="text-center py-8 text-red-600">
            <p>Error loading team members: {membersError}</p>
          </div>
        ) : (
          <TeamMemberList members={members || []} isAdmin={isAdmin} />
        )}
      </Card>

      {isAdmin && (
        <Card className="p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">Pending Invitations</h3>
            <p className="text-sm text-muted-foreground">
              Invitations that have been sent but not yet accepted
            </p>
          </div>

          {invitesError ? (
            <div className="text-center py-8 text-red-600">
              <p>Error loading invites: {invitesError}</p>
            </div>
          ) : invites && invites.length > 0 ? (
            <PendingInvitesList invites={invites} />
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No pending invitations</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
