'use client';

import { useState } from 'react';
import { updateOrganization } from '@/app/actions/organizations';
import type { Organization } from '@/app/actions/organizations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface OrganizationFormProps {
  organization: Organization;
}

export function OrganizationForm({ organization }: OrganizationFormProps) {
  const [name, setName] = useState(organization.name);
  const [yourDomain, setYourDomain] = useState(organization.your_domain || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    const result = await updateOrganization({
      name,
      your_domain: yourDomain,
    });

    setLoading(false);

    if (result.success) {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } else {
      setError(result.error || 'Failed to update organization');
    }
  };

  const hasChanges =
    name !== organization.name ||
    yourDomain !== (organization.your_domain || '');

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert variant="success">
          <AlertDescription>Organization updated successfully!</AlertDescription>
        </Alert>
      )}

      <div>
        <Label htmlFor="org-name">Organization Name *</Label>
        <Input
          id="org-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          disabled={loading}
          className="mt-1"
          placeholder="Acme Corp"
        />
        <p className="text-xs text-muted-foreground mt-1">
          This name is visible to all team members
        </p>
      </div>

      <div>
        <Label htmlFor="org-slug">Organization Slug</Label>
        <Input
          id="org-slug"
          type="text"
          value={organization.slug}
          disabled
          className="mt-1 bg-gray-50 dark:bg-gray-900"
        />
        <p className="text-xs text-muted-foreground mt-1">
          The URL-friendly identifier for your organization (cannot be changed)
        </p>
      </div>

      <div>
        <Label htmlFor="your-domain">Your Domain</Label>
        <Input
          id="your-domain"
          type="text"
          value={yourDomain}
          onChange={(e) => setYourDomain(e.target.value)}
          disabled={loading}
          className="mt-1"
          placeholder="example.com"
        />
        <p className="text-xs text-muted-foreground mt-1">
          Your company&apos;s primary domain for citation tracking and analytics
        </p>
      </div>

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setName(organization.name);
            setYourDomain(organization.your_domain || '');
            setError(null);
            setSuccess(false);
          }}
          disabled={loading || !hasChanges}
        >
          Reset
        </Button>
        <Button type="submit" disabled={loading || !hasChanges}>
          {loading ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}
