'use client';

import { useState } from 'react';
import type { ScheduledReport } from '@/app/actions/scheduled-reports';
import {
  executeReportNow,
  toggleReportStatus,
  deleteScheduledReport,
} from '@/app/actions/scheduled-reports';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { MoreVertical, Play, Pause, Trash2, Mail, Calendar, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface ScheduledReportsListProps {
  reports: ScheduledReport[];
}

export function ScheduledReportsList({ reports: initialReports }: ScheduledReportsListProps) {
  const router = useRouter();
  const [reports, setReports] = useState(initialReports);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<string | null>(null);

  const handleExecuteNow = async (reportId: string) => {
    setLoadingId(reportId);
    try {
      const result = await executeReportNow(reportId, true);
      if (result.success) {
        toast.success('Report generated and sent successfully');
        router.refresh();
      } else {
        toast.error(`Failed to execute report: ${result.error}`);
      }
    } catch (_error) {
      toast.error('An error occurred while executing the report');
    } finally {
      setLoadingId(null);
    }
  };

  const handleToggleStatus = async (reportId: string, currentStatus: 'active' | 'paused') => {
    setLoadingId(reportId);
    try {
      const newStatus = currentStatus === 'active' ? 'paused' : 'active';
      const result = await toggleReportStatus(reportId, newStatus);
      if (result.success) {
        setReports((prev) =>
          prev.map((r) => (r.id === reportId ? { ...r, status: newStatus } : r))
        );
        toast.success(`Report ${newStatus === 'active' ? 'resumed' : 'paused'}`);
      } else {
        toast.error(`Failed to update report: ${result.error}`);
      }
    } catch (_error) {
      toast.error('An error occurred while updating the report');
    } finally {
      setLoadingId(null);
    }
  };

  const handleDelete = async () => {
    if (!reportToDelete) return;

    setLoadingId(reportToDelete);
    try {
      const result = await deleteScheduledReport(reportToDelete);
      if (result.success) {
        setReports((prev) => prev.filter((r) => r.id !== reportToDelete));
        toast.success('Report deleted successfully');
      } else {
        toast.error(`Failed to delete report: ${result.error}`);
      }
    } catch (_error) {
      toast.error('An error occurred while deleting the report');
    } finally {
      setLoadingId(null);
      setDeleteDialogOpen(false);
      setReportToDelete(null);
    }
  };

  const formatFrequency = (report: ScheduledReport): string => {
    const { frequency, day_of_week, day_of_month, time_of_day } = report;
    const time = time_of_day || '09:00:00';
    const [hour, minute] = time.split(':');
    const timeStr = `${hour}:${minute}`;

    switch (frequency) {
      case 'daily':
        return `Daily at ${timeStr}`;
      case 'weekly':
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayName = day_of_week !== null ? days[day_of_week] : 'Monday';
        return `Weekly on ${dayName} at ${timeStr}`;
      case 'monthly':
        const day = day_of_month || 1;
        return `Monthly on day ${day} at ${timeStr}`;
      default:
        return frequency;
    }
  };

  const formatNextRun = (nextScheduledAt: string | null): string => {
    if (!nextScheduledAt) return 'Not scheduled';
    const date = new Date(nextScheduledAt);
    const now = new Date();
    const diff = date.getTime() - now.getTime();

    if (diff < 0) return 'Overdue';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) return `in ${days} day${days !== 1 ? 's' : ''}`;
    if (hours > 0) return `in ${hours} hour${hours !== 1 ? 's' : ''}`;
    return 'Soon';
  };

  if (reports.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Mail className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No scheduled reports</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Create your first scheduled report to automate report delivery
          </p>
          <Button onClick={() => router.push('/dashboard/settings/reports/new')}>
            Create Report
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="grid gap-4">
        {reports.map((report) => (
          <Card key={report.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle>{report.name}</CardTitle>
                    <Badge variant={report.status === 'active' ? 'default' : 'secondary'}>
                      {report.status}
                    </Badge>
                  </div>
                  {report.description && (
                    <CardDescription>{report.description}</CardDescription>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" disabled={loadingId === report.id}>
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleExecuteNow(report.id)}>
                      <Play className="mr-2 h-4 w-4" />
                      Run Now
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleToggleStatus(report.id, report.status)}
                    >
                      <Pause className="mr-2 h-4 w-4" />
                      {report.status === 'active' ? 'Pause' : 'Resume'}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => {
                        setReportToDelete(report.id);
                        setDeleteDialogOpen(true);
                      }}
                      className="text-destructive"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{formatFrequency(report)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    Next: {formatNextRun(report.next_scheduled_at)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {report.recipients.length} recipient{report.recipients.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
              {report.last_sent_at && (
                <div className="mt-4 text-xs text-muted-foreground">
                  Last sent: {new Date(report.last_sent_at).toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Scheduled Report</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this scheduled report? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
