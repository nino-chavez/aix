'use client';

import { useState } from 'react';
import type { TeamMember } from '@/app/actions/team';
import { updateMemberRole, removeMember } from '@/app/actions/team';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Trash2 } from 'lucide-react';

interface TeamMemberListProps {
  members: TeamMember[];
  isAdmin: boolean;
}

const roleColors: Record<string, string> = {
  admin: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  editor: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  analyst: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  viewer: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
};

export function TeamMemberList({ members, isAdmin }: TeamMemberListProps) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleRoleChange = async (userId: string, newRole: string) => {
    setLoading(userId);
    const result = await updateMemberRole(
      userId,
      newRole as 'admin' | 'editor' | 'analyst' | 'viewer'
    );
    setLoading(null);

    if (!result.success) {
      alert(result.error || 'Failed to update role');
    }
  };

  const handleRemoveMember = async (userId: string, name: string) => {
    if (!confirm(`Are you sure you want to remove ${name} from the organization?`)) {
      return;
    }

    setLoading(userId);
    const result = await removeMember(userId);
    setLoading(null);

    if (!result.success) {
      alert(result.error || 'Failed to remove member');
    }
  };

  if (members.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No team members found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {members.map((member) => {
        const displayName = member.user_profiles?.full_name || 'Unknown User';
        const isLoading = loading === member.user_id;

        return (
          <div
            key={member.user_id}
            className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
          >
            <div className="flex items-center gap-4 flex-1">
              <div className="h-10 w-10 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-brand-600 dark:text-brand-400 font-semibold">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="font-medium">{displayName}</p>
                <p className="text-sm text-muted-foreground">
                  {member.auth_users?.email || 'No email'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isAdmin ? (
                <Select
                  value={member.role}
                  onValueChange={(value) => handleRoleChange(member.user_id, value)}
                  disabled={isLoading}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="analyst">Analyst</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge className={roleColors[member.role]}>
                  {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                </Badge>
              )}

              {isAdmin && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveMember(member.user_id, displayName)}
                  disabled={isLoading}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
