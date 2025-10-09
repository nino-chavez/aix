'use client';

import { useState } from 'react';
import type { PendingInvite } from '@/app/actions/team';
import { cancelInvite } from '@/app/actions/team';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';

interface PendingInvitesListProps {
  invites: PendingInvite[];
}

const roleColors: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  editor: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  analyst: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  viewer: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
};

export function PendingInvitesList({ invites }: PendingInvitesListProps) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleCancelInvite = async (inviteId: string, email: string) => {
    if (!confirm(`Cancel invitation for ${email}?`)) {
      return;
    }

    setLoading(inviteId);
    const result = await cancelInvite(inviteId);
    setLoading(null);

    if (!result.success) {
      alert(result.error || 'Failed to cancel invitation');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diffMs = expiry.getTime() - now.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays > 1) {
      return `Expires in ${diffDays} days`;
    } else if (diffDays === 1) {
      return 'Expires tomorrow';
    } else {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHours > 0) {
        return `Expires in ${diffHours} hours`;
      }
      return 'Expires soon';
    }
  };

  return (
    <div className="space-y-3">
      {invites.map((invite) => {
        const isLoading = loading === invite.id;

        return (
          <div
            key={invite.id}
            className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
          >
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <p className="font-medium">{invite.email}</p>
                <Badge className={roleColors[invite.role]}>
                  {invite.role.charAt(0).toUpperCase() + invite.role.slice(1)}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Invited {formatDate(invite.created_at)} •{' '}
                {getTimeRemaining(invite.expires_at)}
              </p>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCancelInvite(invite.id, invite.email)}
              disabled={isLoading}
              className="text-gray-600 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
