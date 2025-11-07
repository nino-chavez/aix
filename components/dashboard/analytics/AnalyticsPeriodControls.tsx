'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  ANALYTICS_PERIOD_OPTIONS,
  type AnalyticsPeriodKey,
} from '@/lib/analytics/periods';

interface AnalyticsPeriodControlsProps {
  periodKey: AnalyticsPeriodKey;
  compare: boolean;
}

export function AnalyticsPeriodControls({
  periodKey,
  compare,
}: AnalyticsPeriodControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateQuery = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '');

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const periodOptions = Object.values(ANALYTICS_PERIOD_OPTIONS);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
      <div className="inline-flex rounded-lg border border-border bg-card p-1 shadow-sm">
        {periodOptions.map((option) => {
          const isActive = option.key === periodKey;
          const buttonLabel = option.label.replace(/^Last\s+/i, '');

          return (
            <Button
              key={option.key}
              type="button"
              size="sm"
              variant={isActive ? 'default' : 'ghost'}
              className={isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}
              onClick={() =>
                updateQuery({ period: option.key === '30d' ? null : option.key })
              }
            >
              {buttonLabel}
            </Button>
          );
        })}
      </div>

      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <Checkbox
          checked={compare}
          onCheckedChange={(checked) =>
            updateQuery({ compare: checked === true ? null : 'false' })
          }
        />
        Compare previous period
      </label>
    </div>
  );
}

