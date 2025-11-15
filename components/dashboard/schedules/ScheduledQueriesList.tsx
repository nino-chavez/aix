'use client';

/**
 * Scheduled Queries List Component
 * Displays all scheduled queries with status and actions
 */

import { useEffect, useState } from 'react';
import { getSchedules, deleteSchedule, updateSchedule, type Schedule } from '@/app/actions/schedules';
import { ScheduleCard } from './ScheduleCard';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Calendar } from 'lucide-react';
import { useToast } from '@/lib/hooks/use-toast';

export function ScheduledQueriesList() {
  const { toast } = useToast();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSchedules = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getSchedules();
      if (result.success && result.data) {
        setSchedules(result.data);
      } else {
        setError(result.error || 'Failed to load schedules');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load schedules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedules();
  }, []);

  const handleDelete = async (scheduleId: string) => {
    try {
      const result = await deleteSchedule(scheduleId);
      if (result.success) {
        toast({
          title: 'Schedule deleted',
          description: 'The schedule has been deleted successfully',
        });
        loadSchedules();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to delete schedule',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to delete schedule',
        variant: 'destructive',
      });
    }
  };

  const handleToggleActive = async (schedule: Schedule) => {
    try {
      const result = await updateSchedule({
        id: schedule.id,
        isActive: !schedule.isActive,
      });
      if (result.success) {
        toast({
          title: schedule.isActive ? 'Schedule paused' : 'Schedule activated',
          description: `The schedule has been ${schedule.isActive ? 'paused' : 'activated'}`,
        });
        loadSchedules();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to update schedule',
          variant: 'destructive',
        });
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to update schedule',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">Loading schedules...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-destructive mb-4">{error}</p>
          <Button onClick={loadSchedules} variant="outline">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (schedules.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No schedules yet</h3>
          <p className="text-muted-foreground mb-4">
            Create your first schedule to automate query executions
          </p>
        </CardContent>
      </Card>
    );
  }

  const activeSchedules = schedules.filter((s) => s.isActive);
  const inactiveSchedules = schedules.filter((s) => !s.isActive);

  return (
    <div className="space-y-6">
      {activeSchedules.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-white mb-4">Active Schedules</h2>
          <div className="grid gap-4">
            {activeSchedules.map((schedule) => (
              <ScheduleCard
                key={schedule.id}
                schedule={schedule}
                onDelete={handleDelete}
                onToggleActive={handleToggleActive}
              />
            ))}
          </div>
        </div>
      )}

      {inactiveSchedules.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-white mb-4">Inactive Schedules</h2>
          <div className="grid gap-4">
            {inactiveSchedules.map((schedule) => (
              <ScheduleCard
                key={schedule.id}
                schedule={schedule}
                onDelete={handleDelete}
                onToggleActive={handleToggleActive}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

