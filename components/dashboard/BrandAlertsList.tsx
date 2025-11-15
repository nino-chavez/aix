'use client';

/**
 * Brand Alerts List Component
 * Displays and manages brand alerts
 * P1-021: Brand Alerts
 * Stream 6: Notifications & Alerts
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertCircle,
  Bell,
  BellOff,
  ChevronRight,
  Edit,
  MoreVertical,
  Plus,
  TrendingUp,
  Trash2,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
  getBrandAlertsAction,
  deleteBrandAlertAction,
  updateBrandAlertAction,
  getAlertStatisticsAction,
} from '@/app/actions/brand-alerts';
import type { BrandAlert } from '@/lib/services/brand-alert-service';
import { useToast } from '@/lib/hooks/use-toast';

interface BrandAlertsListProps {
  organizationId: string;
  onCreateClick?: () => void;
  onEditClick?: (alert: BrandAlert) => void;
  onViewResults?: (alertId: string) => void;
}

export function BrandAlertsList({
  organizationId,
  onCreateClick,
  onEditClick,
  onViewResults,
}: BrandAlertsListProps) {
  const [alerts, setAlerts] = useState<BrandAlert[]>([]);
  const [statistics, setStatistics] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadAlerts();
  }, [organizationId]);

  const loadAlerts = async () => {
    try {
      const data = await getBrandAlertsAction(organizationId);
      setAlerts(data);

      // Load statistics for each alert
      const stats: Record<string, any> = {};
      await Promise.all(
        data.map(async (alert) => {
          try {
            const alertStats = await getAlertStatisticsAction(alert.id);
            stats[alert.id] = alertStats;
          } catch (error) {
            console.error(`Failed to load stats for alert ${alert.id}:`, error);
          }
        })
      );
      setStatistics(stats);
    } catch (error) {
      console.error('Failed to load alerts:', error);
      toast({
        title: 'Error',
        description: 'Failed to load brand alerts',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (alert: BrandAlert) => {
    try {
      await updateBrandAlertAction(alert.id, { isActive: !alert.isActive });
      setAlerts((prev) =>
        prev.map((a) => (a.id === alert.id ? { ...a, isActive: !a.isActive } : a))
      );
      toast({
        title: alert.isActive ? 'Alert paused' : 'Alert activated',
        description: `${alert.name} has been ${alert.isActive ? 'paused' : 'activated'}`,
      });
    } catch (error) {
      console.error('Failed to toggle alert:', error);
      toast({
        title: 'Error',
        description: 'Failed to update alert',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (alert: BrandAlert) => {
    if (!confirm(`Are you sure you want to delete "${alert.name}"?`)) {
      return;
    }

    try {
      await deleteBrandAlertAction(alert.id);
      setAlerts((prev) => prev.filter((a) => a.id !== alert.id));
      toast({
        title: 'Alert deleted',
        description: `${alert.name} has been deleted`,
      });
    } catch (error) {
      console.error('Failed to delete alert:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete alert',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <Bell className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-semibold mb-2">No brand alerts yet</h3>
          <p className="text-sm text-muted-foreground text-center mb-4">
            Create your first brand alert to monitor brand mentions in AI responses
          </p>
          <Button onClick={onCreateClick}>
            <Plus className="h-4 w-4 mr-2" />
            Create Brand Alert
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Brand Alerts</h2>
          <p className="text-muted-foreground">
            Monitor brand mentions and ranking changes in AI responses
          </p>
        </div>
        <Button onClick={onCreateClick}>
          <Plus className="h-4 w-4 mr-2" />
          Create Alert
        </Button>
      </div>

      <div className="grid gap-4">
        {alerts.map((alert) => {
          const stats = statistics[alert.id];
          const isActive = alert.isActive;

          return (
            <Card key={alert.id} className={!isActive ? 'opacity-60' : ''}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-lg">{alert.name}</CardTitle>
                      {!isActive && (
                        <Badge variant="secondary" className="text-xs">
                          <BellOff className="h-3 w-3 mr-1" />
                          Paused
                        </Badge>
                      )}
                      {isActive && alert.alertCount > 0 && (
                        <Badge variant="default" className="text-xs">
                          {alert.alertCount} {alert.alertCount === 1 ? 'alert' : 'alerts'}
                        </Badge>
                      )}
                    </div>
                    {alert.description && (
                      <CardDescription className="mt-1">{alert.description}</CardDescription>
                    )}
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEditClick?.(alert)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleToggleActive(alert)}>
                        {isActive ? (
                          <>
                            <BellOff className="h-4 w-4 mr-2" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Bell className="h-4 w-4 mr-2" />
                            Activate
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onViewResults?.(alert.id)}>
                        <TrendingUp className="h-4 w-4 mr-2" />
                        View Results
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleDelete(alert)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Keywords */}
                <div className="space-y-2">
                  <div>
                    <p className="text-sm font-medium mb-1">Brand Keywords</p>
                    <div className="flex flex-wrap gap-1">
                      {alert.brandKeywords.map((keyword) => (
                        <Badge key={keyword} variant="secondary" className="text-xs">
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {alert.competitorKeywords.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-1">Competitor Keywords</p>
                      <div className="flex flex-wrap gap-1">
                        {alert.competitorKeywords.map((keyword) => (
                          <Badge key={keyword} variant="outline" className="text-xs">
                            {keyword}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Statistics */}
                {stats && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t">
                    <div>
                      <p className="text-xs text-muted-foreground">Total Checks</p>
                      <p className="text-lg font-semibold">{stats.totalChecks}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Mentions</p>
                      <p className="text-lg font-semibold">{stats.mentionsDetected}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Avg Ranking</p>
                      <p className="text-lg font-semibold">
                        {stats.avgRanking ? `#${Math.round(stats.avgRanking)}` : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Last Check</p>
                      <p className="text-sm">
                        {stats.lastCheck
                          ? formatDistanceToNow(new Date(stats.lastCheck), {
                              addSuffix: true,
                            })
                          : 'Never'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Triggers */}
                <div className="flex gap-2 text-xs text-muted-foreground pt-2 border-t">
                  {alert.triggerOnMention && (
                    <Badge variant="outline" className="text-xs">
                      New Mentions
                    </Badge>
                  )}
                  {alert.triggerOnRankingChange && (
                    <Badge variant="outline" className="text-xs">
                      Ranking Changes (≥{alert.minRankingChange})
                    </Badge>
                  )}
                  {alert.triggerOnSentimentChange && (
                    <Badge variant="outline" className="text-xs">
                      Sentiment Changes
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
