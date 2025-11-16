/**
 * Query Set Detail Tabs
 * Tabbed interface for queries, versions, sharing, and analytics
 */

'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { FileText, History, Share2, BarChart3 } from 'lucide-react';
import { QuerySetTable } from './QuerySetTable';
import { VersionHistoryTimeline } from '../versioning/VersionHistoryTimeline';
import { VersionComparisonViewer } from '../versioning/VersionComparisonViewer';
import { VersionViewDialog } from '../versioning/VersionViewDialog';
import { ShareLinksList } from '../sharing/ShareLinksList';
import { ShareAccessAuditLog } from '../sharing/ShareAccessAuditLog';
import { LibraryAnalyticsSummary } from '../analytics/LibraryAnalyticsSummary';
import { LibraryUsageTrendsChart } from '../analytics/LibraryUsageTrendsChart';
import { LibraryTopPerformersTable } from '../analytics/LibraryTopPerformersTable';

interface QuerySetDetailTabsProps {
  querySetId: string;
  queries: any[];
  versions?: any[];
  shareLinks?: any[];
  accessLogs?: any[];
  loadingVersions?: boolean;
  loadingShares?: boolean;
  onRestoreVersion?: (versionId: string) => Promise<void>;
  onToggleShareActive?: (linkId: string, isActive: boolean) => Promise<void>;
  onDeleteShare?: (linkId: string) => Promise<void>;
}

export function QuerySetDetailTabs({
  queries,
  versions = [],
  shareLinks = [],
  accessLogs = [],
  loadingVersions = false,
  loadingShares = false,
  onRestoreVersion,
  onToggleShareActive,
  onDeleteShare,
}: QuerySetDetailTabsProps) {
  const [activeTab, setActiveTab] = useState('queries');
  const [viewingVersionId, setViewingVersionId] = useState<string | null>(null);
  const [comparingVersions, setComparingVersions] = useState<{ fromId: string; toId: string } | null>(null);

  const handleRestoreVersion = async (versionId: string) => {
    if (onRestoreVersion) {
      await onRestoreVersion(versionId);
    }
  };

  const handleCompareVersions = (fromId: string, toId: string) => {
    setComparingVersions({ fromId, toId });
  };

  const handleViewVersion = (versionId: string) => {
    setViewingVersionId(versionId);
  };

  return (
    <>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full justify-start gap-2 border-b border-border bg-background/60 px-1">
          <TabsTrigger
            value="queries"
            className="flex items-center gap-2 rounded-none border-b-2 border-transparent px-5 py-3 text-sm font-medium text-muted-foreground data-[state=active]:border-brand-500 data-[state=active]:text-foreground"
          >
            <FileText className="h-4 w-4" />
            Queries ({queries.length})
          </TabsTrigger>
          <TabsTrigger
            value="versions"
            className="flex items-center gap-2 rounded-none border-b-2 border-transparent px-5 py-3 text-sm font-medium text-muted-foreground data-[state=active]:border-brand-500 data-[state=active]:text-foreground"
          >
            <History className="h-4 w-4" />
            Versions {versions.length > 0 ? `(${versions.length})` : ''}
          </TabsTrigger>
          <TabsTrigger
            value="sharing"
            className="flex items-center gap-2 rounded-none border-b-2 border-transparent px-5 py-3 text-sm font-medium text-muted-foreground data-[state=active]:border-brand-500 data-[state=active]:text-foreground"
          >
            <Share2 className="h-4 w-4" />
            Sharing {shareLinks.length > 0 ? `(${shareLinks.length})` : ''}
          </TabsTrigger>
          <TabsTrigger
            value="analytics"
            className="flex items-center gap-2 rounded-none border-b-2 border-transparent px-5 py-3 text-sm font-medium text-muted-foreground data-[state=active]:border-brand-500 data-[state=active]:text-foreground"
          >
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="queries" className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <QuerySetTable queries={queries} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="versions" className="space-y-4">
          {comparingVersions ? (
            <VersionComparisonViewer
              fromVersion={{
                versionNumber: 1,
                name: 'Version 1',
                createdAt: new Date().toISOString(),
              }}
              toVersion={{
                versionNumber: 2,
                name: 'Version 2',
                createdAt: new Date().toISOString(),
              }}
              diffs={[]}
              loading={false}
            />
          ) : (
            <VersionHistoryTimeline
              versions={versions}
              onRestore={handleRestoreVersion}
              onCompare={handleCompareVersions}
              onView={handleViewVersion}
              loading={loadingVersions}
            />
          )}
        </TabsContent>

        <TabsContent value="sharing" className="space-y-4">
          <ShareLinksList
            shareLinks={shareLinks}
            onCopy={(url) => console.log('Copied:', url)}
            onViewAnalytics={(linkId) => console.log('View analytics:', linkId)}
            onEdit={(linkId) => console.log('Edit:', linkId)}
            onToggleActive={(linkId, isActive) => {
              if (onToggleShareActive) {
                onToggleShareActive(linkId, isActive);
              }
            }}
            onDelete={(linkId) => {
              if (onDeleteShare) {
                onDeleteShare(linkId);
              }
            }}
            loading={loadingShares}
          />

          <ShareAccessAuditLog accessLogs={accessLogs} loading={loadingShares} limit={50} />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <LibraryAnalyticsSummary
            stats={{
              totalItems: 1,
              totalExecutions: 0,
              avgSuccessRate: 0,
              totalCost: 0,
              uniqueUsers: 0,
              topItems: [],
              trendData: {
                executionTrend: 0,
                costTrend: 0,
                userGrowth: 0,
              },
            }}
            loading={false}
          />

          <LibraryUsageTrendsChart
            data={[]}
            loading={false}
          />

          <LibraryTopPerformersTable
            performers={[]}
            loading={false}
          />
        </TabsContent>
      </Tabs>

      {/* Version View Dialog */}
      <VersionViewDialog
        open={!!viewingVersionId}
        onOpenChange={(open) => !open && setViewingVersionId(null)}
        version={null}
        loading={false}
      />
    </>
  );
}
