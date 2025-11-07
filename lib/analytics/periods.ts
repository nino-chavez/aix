export type AnalyticsPeriodKey = '7d' | '30d' | '90d';

export interface AnalyticsPeriodOption {
  key: AnalyticsPeriodKey;
  label: string;
  days: number;
}

export const ANALYTICS_PERIOD_OPTIONS: Record<AnalyticsPeriodKey, AnalyticsPeriodOption> = {
  '7d': {
    key: '7d',
    label: 'Last 7 days',
    days: 7,
  },
  '30d': {
    key: '30d',
    label: 'Last 30 days',
    days: 30,
  },
  '90d': {
    key: '90d',
    label: 'Last 90 days',
    days: 90,
  },
} as const;

export interface AnalyticsPeriodRange {
  key: AnalyticsPeriodKey;
  label: string;
  days: number;
  start: Date;
  end: Date;
  previousStart: Date;
  previousEnd: Date;
}

function isAnalyticsPeriodKey(value: string): value is AnalyticsPeriodKey {
  return value === '7d' || value === '30d' || value === '90d';
}

export function resolveAnalyticsPeriod(input?: string | null): AnalyticsPeriodOption {
  if (input && isAnalyticsPeriodKey(input)) {
    return ANALYTICS_PERIOD_OPTIONS[input];
  }

  return ANALYTICS_PERIOD_OPTIONS['30d'];
}

export function computeAnalyticsPeriodRange(
  key: AnalyticsPeriodKey,
  referenceDate: Date = new Date()
): AnalyticsPeriodRange {
  const option = ANALYTICS_PERIOD_OPTIONS[key];
  const end = new Date(referenceDate);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - option.days);

  const previousEnd = new Date(start);
  const previousStart = new Date(previousEnd);
  previousStart.setUTCDate(previousStart.getUTCDate() - option.days);

  return {
    key: option.key,
    label: option.label,
    days: option.days,
    start,
    end,
    previousStart,
    previousEnd,
  };
}

