'use client';

/**
 * Schedule Card Component
 * Displays a single schedule with status and actions
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Calendar,
  Clock,
  Play,
  Pause,
  Trash2,
  Edit,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import type { Schedule } from '@/app/actions/schedules';
// Format date relative to now
function formatDateRelative(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
}

interface ScheduleCardProps {
  schedule: Schedule;
  onDelete: (id: string) => void;
  onToggleActive: (schedule: Schedule) => void;
}

const frequencyLabels: Record<string, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  custom: 'Custom',
};

const providerColors: Record<string, string> = {
  claude: 'bg-blue-500',
  gemini: 'bg-green-500',
  gpt4: 'bg-purple-500',
  perplexity: 'bg-orange-500',
};

export function ScheduleCard({ schedule, onDelete, onToggleActive }: ScheduleCardProps) {
  const nextRunDate = schedule.nextRun ? new Date(schedule.nextRun) : null;
  const lastRunDate = schedule.lastRun ? new Date(schedule.lastRun) : null;

  return (
    <Card className={!schedule.isActive ? 'opacity-60' : ''}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <CardTitle className="text-lg">{schedule.name}</CardTitle>
              <Badge variant={schedule.isActive ? 'default' : 'secondary'}>
                {schedule.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            {schedule.description && (
              <p className="text-sm text-muted-foreground">{schedule.description}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onToggleActive(schedule)}
            >
              {schedule.isActive ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>
            <Link href={`/dashboard/schedules/${schedule.id}`}>
              <Button variant="ghost" size="sm">
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(schedule.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Schedule Details */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Frequency</p>
              <p className="font-semibold">{frequencyLabels[schedule.frequency]}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Time</p>
              <p className="font-semibold">{schedule.timeOfDay}</p>
            </div>
            {nextRunDate && (
              <div>
                <p className="text-muted-foreground">Next Run</p>
                <p className="font-semibold">
                  {formatDateRelative(nextRunDate)}
                </p>
              </div>
            )}
            {lastRunDate && (
              <div>
                <p className="text-muted-foreground">Last Run</p>
                <p className="font-semibold">
                  {formatDateRelative(lastRunDate)}
                </p>
              </div>
            )}
          </div>

          {/* Providers */}
          <div>
            <p className="text-sm text-muted-foreground mb-2">Providers</p>
            <div className="flex flex-wrap gap-1">
              {schedule.providers.map((provider) => (
                <Badge
                  key={provider}
                  className={`${providerColors[provider] || 'bg-gray-500'} text-white text-xs`}
                >
                  {provider}
                </Badge>
              ))}
            </div>
          </div>

          {/* Query Info */}
          <div>
            <p className="text-sm text-muted-foreground">
              {schedule.querySetId
                ? 'Query Set'
                : schedule.queryIds.length > 0
                ? `${schedule.queryIds.length} queries`
                : 'No queries'}
            </p>
          </div>

          {/* View Details Link */}
          <Link href={`/dashboard/schedules/${schedule.id}`}>
            <Button variant="outline" size="sm" className="w-full">
              View Details
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

