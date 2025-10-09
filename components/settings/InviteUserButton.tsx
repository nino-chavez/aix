'use client';

import { useState } from 'react';
import { inviteUser } from '@/app/actions/team';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserPlus } from 'lucide-react';

export function InviteUserButton() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'editor' | 'analyst' | 'viewer'>('viewer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    const result = await inviteUser(email, role);

    setLoading(false);

    if (result.success) {
      setSuccess(true);
      setEmail('');
      setRole('viewer');
      setTimeout(() => {
        setSuccess(false);
        setOpen(false);
      }, 2000);
    } else {
      setError(result.error || 'Failed to send invitation');
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button>
          <UserPlus className="h-4 w-4 mr-2" />
          Invite Member
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Invite Team Member</SheetTitle>
          <SheetDescription>
            Send an invitation to join your organization
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert variant="success">
              <AlertDescription>Invitation sent successfully!</AlertDescription>
            </Alert>
          )}

          <div>
            <Label htmlFor="invite-email">Email Address *</Label>
            <Input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
              className="mt-1"
              placeholder="colleague@example.com"
            />
            <p className="text-xs text-muted-foreground mt-1">
              They will receive an invitation link via email
            </p>
          </div>

          <div>
            <Label htmlFor="invite-role">Role *</Label>
            <Select value={role} onValueChange={(value: any) => setRole(value)} disabled={loading}>
              <SelectTrigger id="invite-role" className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="viewer">Viewer - Read-only access</SelectItem>
                <SelectItem value="analyst">Analyst - Can run queries</SelectItem>
                <SelectItem value="editor">Editor - Can manage content</SelectItem>
                <SelectItem value="admin">Admin - Full access</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              You can change their role later
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-medium">Role Permissions</h4>
            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>Admin:</strong> Full access to all features and settings</p>
              <p><strong>Editor:</strong> Can manage queries, content, and analytics</p>
              <p><strong>Analyst:</strong> Can run queries and view analytics</p>
              <p><strong>Viewer:</strong> Can only view analytics and reports</p>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Sending...' : 'Send Invitation'}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
