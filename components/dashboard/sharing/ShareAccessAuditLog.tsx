/**
 * Share Access Audit Log
 * Display access history for shared items
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Eye, Play, Copy, FileDown, User, Mail, Globe, Monitor, CheckCircle, XCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface AccessLogEntry {
  id: string;
  action: 'view' | 'execute' | 'copy' | 'download';
  accessedBy: string | null;
  accessEmail: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  success: boolean;
  errorMessage: string | null;
  accessedAt: string;
}

interface ShareAccessAuditLogProps {
  accessLogs: AccessLogEntry[];
  loading?: boolean;
  limit?: number;
}

export function ShareAccessAuditLog({ accessLogs, loading, limit = 50 }: ShareAccessAuditLogProps) {
  const displayLogs = limit ? accessLogs.slice(0, limit) : accessLogs;

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'view':
        return <Eye className="h-3.5 w-3.5" />;
      case 'execute':
        return <Play className="h-3.5 w-3.5" />;
      case 'copy':
        return <Copy className="h-3.5 w-3.5" />;
      case 'download':
        return <FileDown className="h-3.5 w-3.5" />;
      default:
        return null;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'view':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'execute':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'copy':
        return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      case 'download':
        return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      default:
        return 'bg-white/10 text-white/70 border-white/20';
    }
  };

  const getBrowserFromUserAgent = (userAgent: string | null): string => {
    if (!userAgent) return 'Unknown';

    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';

    return 'Unknown';
  };

  if (loading) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <div className="h-5 bg-white/10 rounded w-40 mb-2" />
          <div className="h-4 bg-white/10 rounded w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-white/5 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!accessLogs || accessLogs.length === 0) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Access Audit Log
          </CardTitle>
          <CardDescription>Track who accessed this share link</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-white/40">
            No access activity yet
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Access Audit Log
        </CardTitle>
        <CardDescription>
          {accessLogs.length} access event(s)
          {limit && accessLogs.length > limit && ` (showing ${limit})`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {displayLogs.map((log) => (
            <div
              key={log.id}
              className={cn(
                'rounded-lg border p-3 transition-colors',
                log.success
                  ? 'bg-white/[0.02] border-white/10 hover:border-white/20'
                  : 'bg-red-500/5 border-red-500/20'
              )}
            >
              <div className="flex items-start justify-between gap-4">
                {/* Main info */}
                <div className="flex-1 min-w-0 space-y-2">
                  {/* Action and status */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant="outline"
                      className={cn('text-xs flex items-center gap-1', getActionColor(log.action))}
                    >
                      {getActionIcon(log.action)}
                      {log.action}
                    </Badge>

                    {log.success ? (
                      <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20 text-xs flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        Success
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-red-500/10 text-red-500 border-red-500/20 text-xs flex items-center gap-1">
                        <XCircle className="h-3 w-3" />
                        Failed
                      </Badge>
                    )}

                    <span className="text-xs text-white/40">
                      {formatDistanceToNow(new Date(log.accessedAt), { addSuffix: true })}
                    </span>
                  </div>

                  {/* User info */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-white/60">
                    {log.accessEmail && (
                      <div className="flex items-center gap-1.5">
                        <Mail className="h-3 w-3" />
                        <span className="truncate">{log.accessEmail}</span>
                      </div>
                    )}

                    {!log.accessEmail && !log.accessedBy && (
                      <div className="flex items-center gap-1.5">
                        <User className="h-3 w-3" />
                        <span>Anonymous</span>
                      </div>
                    )}

                    {log.ipAddress && (
                      <div className="flex items-center gap-1.5">
                        <Globe className="h-3 w-3" />
                        <span className="font-mono">{log.ipAddress}</span>
                      </div>
                    )}

                    {log.userAgent && (
                      <div className="flex items-center gap-1.5">
                        <Monitor className="h-3 w-3" />
                        <span>{getBrowserFromUserAgent(log.userAgent)}</span>
                      </div>
                    )}
                  </div>

                  {/* Error message */}
                  {!log.success && log.errorMessage && (
                    <div className="text-xs text-red-500 mt-1">
                      {log.errorMessage}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary stats */}
        <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-lg font-semibold text-white">
              {accessLogs.filter((l) => l.action === 'view').length}
            </div>
            <div className="text-xs text-white/40">Views</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-white">
              {accessLogs.filter((l) => l.action === 'execute').length}
            </div>
            <div className="text-xs text-white/40">Executions</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-white">
              {accessLogs.filter((l) => l.action === 'copy').length}
            </div>
            <div className="text-xs text-white/40">Copies</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-white">
              {accessLogs.filter((l) => l.success).length}
            </div>
            <div className="text-xs text-white/40">Successful</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
