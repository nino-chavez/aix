'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, Trash2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { restoreRecord } from '@/app/actions/soft-delete';

interface DeletedItemsListProps {
  organizations: any[];
  querySets: any[];
  apiKeys: any[];
}

export function DeletedItemsList({
  organizations,
  querySets,
  apiKeys,
}: DeletedItemsListProps) {
  const router = useRouter();
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRestore = async (
    table: 'organizations' | 'query_sets' | 'api_keys',
    id: string,
    _name: string
  ) => {
    setRestoringId(id);
    setError(null);

    try {
      const result = await restoreRecord(table, id, [
        '/dashboard/admin/deleted-items',
        '/dashboard/library',
        '/dashboard/settings/api-keys',
      ]);

      if (result.success) {
        router.refresh();
      } else {
        setError(result.error || 'Failed to restore item');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore item');
    } finally {
      setRestoringId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const totalDeleted = organizations.length + querySets.length + apiKeys.length;

  if (totalDeleted === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Trash2 className="h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 text-lg font-medium">No Deleted Items</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            All items are active. Deleted items will appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Organizations */}
      {organizations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Deleted Organizations</CardTitle>
            <CardDescription>
              {organizations.length} organization{organizations.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {organizations.map((org: any) => (
                <div
                  key={org.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="space-y-1">
                    <p className="font-medium">{org.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Deleted {formatDate(org.deleted_at)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRestore('organizations', org.id, org.name)}
                    disabled={restoringId === org.id}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    {restoringId === org.id ? 'Restoring...' : 'Restore'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Query Sets */}
      {querySets.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Deleted Query Sets</CardTitle>
            <CardDescription>
              {querySets.length} query set{querySets.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {querySets.map((qs: any) => (
                <div
                  key={qs.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="space-y-1">
                    <p className="font-medium">{qs.name}</p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>Deleted {formatDate(qs.deleted_at)}</span>
                      {qs.total_queries && (
                        <span>{qs.total_queries} queries</span>
                      )}
                    </div>
                    {qs.description && (
                      <p className="text-sm text-muted-foreground">
                        {qs.description}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRestore('query_sets', qs.id, qs.name)}
                    disabled={restoringId === qs.id}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    {restoringId === qs.id ? 'Restoring...' : 'Restore'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* API Keys */}
      {apiKeys.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Deleted API Keys</CardTitle>
            <CardDescription>
              {apiKeys.length} API key{apiKeys.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {apiKeys.map((key: any) => (
                <div
                  key={key.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="space-y-1">
                    <p className="font-medium">{key.key_name}</p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>Deleted {formatDate(key.deleted_at)}</span>
                      <span className="capitalize">{key.provider}</span>
                      {key.last_used_at && (
                        <span>Last used {formatDate(key.last_used_at)}</span>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRestore('api_keys', key.id, key.key_name)}
                    disabled={restoringId === key.id}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    {restoringId === key.id ? 'Restoring...' : 'Restore'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Alert */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Data Retention Policy</AlertTitle>
        <AlertDescription>
          Deleted items are retained for 90 days before being permanently purged.
          Restoring an item will make it immediately available again.
        </AlertDescription>
      </Alert>
    </div>
  );
}
