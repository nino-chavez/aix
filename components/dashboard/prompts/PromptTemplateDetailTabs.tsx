/**
 * Prompt Template Detail Tabs
 * Tabbed interface for template content, versions, sharing, and analytics
 */

'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, History, Share2, BarChart3 } from 'lucide-react';
import { VersionHistoryTimeline } from '../versioning/VersionHistoryTimeline';
import { VersionComparisonViewer } from '../versioning/VersionComparisonViewer';
import { VersionViewDialog } from '../versioning/VersionViewDialog';
import { ShareLinksList } from '../sharing/ShareLinksList';
import { ShareAccessAuditLog } from '../sharing/ShareAccessAuditLog';
import { LibraryAnalyticsSummary } from '../analytics/LibraryAnalyticsSummary';
import { LibraryUsageTrendsChart } from '../analytics/LibraryUsageTrendsChart';
import { LibraryTopPerformersTable } from '../analytics/LibraryTopPerformersTable';

interface PromptTemplateDetailTabsProps {
  templateId: string;
  template: {
    template: string;
    variables?: string[];
    tags?: string[];
    description?: string | null;
  };
  versions?: any[];
  shareLinks?: any[];
  accessLogs?: any[];
  loadingVersions?: boolean;
  loadingShares?: boolean;
  onRestoreVersion?: (versionId: string) => Promise<void>;
  onToggleShareActive?: (linkId: string, isActive: boolean) => Promise<void>;
  onDeleteShare?: (linkId: string) => Promise<void>;
}

export function PromptTemplateDetailTabs({
  template,
  versions = [],
  shareLinks = [],
  accessLogs = [],
  loadingVersions = false,
  loadingShares = false,
  onRestoreVersion,
  onToggleShareActive,
  onDeleteShare,
}: PromptTemplateDetailTabsProps) {
  const [activeTab, setActiveTab] = useState('template');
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
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="template" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Template
          </TabsTrigger>
          <TabsTrigger value="versions" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            Versions
          </TabsTrigger>
          <TabsTrigger value="sharing" className="flex items-center gap-2">
            <Share2 className="h-4 w-4" />
            Sharing
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="template" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Template</CardTitle>
              <CardDescription>
                Use variables in {'{'}curly braces{'}'} for dynamic content
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg bg-muted p-4">
                <pre className="whitespace-pre-wrap font-mono text-sm">
                  {template.template}
                </pre>
              </div>

              {/* Variables */}
              {Array.isArray(template.variables) && template.variables.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-semibold mb-2">Variables:</h4>
                  <div className="flex flex-wrap gap-2">
                    {template.variables.map((variable) => (
                      <Badge key={variable} variant="secondary">
                        {'{'}
                        {variable}
                        {'}'}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {template.tags && template.tags.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-semibold mb-2">Tags:</h4>
                  <div className="flex flex-wrap gap-2">
                    {template.tags.map((tag) => (
                      <Badge key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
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

          <LibraryUsageTrendsChart data={[]} loading={false} />

          <LibraryTopPerformersTable performers={[]} loading={false} />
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
