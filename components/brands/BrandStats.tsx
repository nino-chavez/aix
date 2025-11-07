/**
 * Brand Stats Component
 *
 * Display key metrics about brands and mentions.
 */

import { getBrandStats } from '@/app/actions/brands';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Building2, MessageSquare, PieChart, BellRing, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

function formatDelta(delta: number): { label: string; className: string } {
  if (!Number.isFinite(delta)) {
    return { label: '0%', className: 'text-muted-foreground' };
  }

  if (delta > 0) {
    return { label: `+${delta.toFixed(1)}%`, className: 'text-green-500' };
  }

  if (delta < 0) {
    return { label: `${delta.toFixed(1)}%`, className: 'text-red-500' };
  }

  return { label: '0%', className: 'text-muted-foreground' };
}

export async function BrandStats() {
  const result = await getBrandStats();

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-10">
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load brand stats'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const stats = result.data;
  const mentionDelta = (() => {
    if (!stats.mentions_previous || stats.mentions_previous === 0) {
      return stats.total_mentions > 0 ? 100 : 0;
    }
    return ((stats.total_mentions - stats.mentions_previous) / stats.mentions_previous) * 100;
  })();

  const shareOfVoiceYour = stats.share_of_voice?.your_brands ?? 0;
  const shareOfVoiceCompetitors = stats.share_of_voice?.competitors ?? 0;
  const alertsOpen = stats.alerts_open ?? 0;
  const totalMentions = stats.total_mentions_current_period ?? stats.total_mentions;

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {/* Total Brands */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Brands</CardTitle>
          <Building2 className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.total_brands}</div>
          <p className="text-xs text-muted-foreground">
            {stats.your_brands} your brands, {stats.competitors} competitors
          </p>
        </CardContent>
      </Card>

      {/* Total Mentions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Mentions</CardTitle>
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2">
            <div className="text-2xl font-bold">{totalMentions}</div>
            <span className={cn('text-xs font-semibold flex items-center gap-1', formatDelta(mentionDelta).className)}>
              {mentionDelta > 0 && <TrendingUp className="h-3 w-3" />}
              {mentionDelta < 0 && <TrendingDown className="h-3 w-3" />}
              {formatDelta(mentionDelta).label}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">Past 7 days vs previous period</p>
        </CardContent>
      </Card>

      {/* Share of Voice */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Share of Voice</CardTitle>
          <PieChart className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
              <span>Your brands</span>
              <span>{shareOfVoiceYour.toFixed(1)}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-primary"
                style={{ width: `${Math.min(shareOfVoiceYour, 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
              <span>Competitors</span>
              <span>{shareOfVoiceCompetitors.toFixed(1)}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-destructive/70"
                style={{ width: `${Math.min(shareOfVoiceCompetitors, 100)}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alerts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Open Alerts</CardTitle>
          <BellRing className="h-4 w-4 text-amber-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-amber-500">{alertsOpen}</div>
          <p className="text-xs text-muted-foreground">Active brand alerts</p>
        </CardContent>
      </Card>
    </div>
  );
}
