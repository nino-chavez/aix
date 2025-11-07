import { Parser } from 'expr-eval';

export type CustomMetricTimeframe = '7d' | '30d' | '90d' | 'all_time';
export type CustomMetricFormat = 'number' | 'currency' | 'percentage';

export interface BaseMetricContext {
  totalQueries: number;
  totalResponses: number;
  totalCitations: number;
  totalCost: number;
  avgCostPerQuery: number;
  avgLatencyMs: number;
  totalTokens: number;
  avgTokensPerQuery: number;
  verifiedCitations: number;
  verificationRate: number;
}

export interface CustomMetricVariableDefinition {
  key: string;
  label: string;
  description: string;
  derived?: boolean;
}

export interface CustomMetricTimeframeOption {
  value: CustomMetricTimeframe;
  label: string;
  description: string;
}

export interface CustomMetricFormatOption {
  value: CustomMetricFormat;
  label: string;
  description: string;
}

export const CUSTOM_METRIC_TIMEFRAME_LABELS: Record<CustomMetricTimeframe, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  all_time: 'All time',
};

export const CUSTOM_METRIC_TIMEFRAME_OPTIONS: CustomMetricTimeframeOption[] = [
  {
    value: '7d',
    label: CUSTOM_METRIC_TIMEFRAME_LABELS['7d'],
    description: 'Metrics calculated from the last 7 days of activity.',
  },
  {
    value: '30d',
    label: CUSTOM_METRIC_TIMEFRAME_LABELS['30d'],
    description: 'Metrics calculated from the last 30 days (default).',
  },
  {
    value: '90d',
    label: CUSTOM_METRIC_TIMEFRAME_LABELS['90d'],
    description: 'Metrics calculated from the last 90 days.',
  },
  {
    value: 'all_time',
    label: CUSTOM_METRIC_TIMEFRAME_LABELS.all_time,
    description: 'Metrics calculated across the full historical dataset.',
  },
];

export const CUSTOM_METRIC_FORMAT_LABELS: Record<CustomMetricFormat, string> = {
  number: 'Number',
  currency: 'Currency (USD)',
  percentage: 'Percentage',
};

export const CUSTOM_METRIC_FORMAT_OPTIONS: CustomMetricFormatOption[] = [
  {
    value: 'number',
    label: CUSTOM_METRIC_FORMAT_LABELS.number,
    description: 'Display as a standard number with optional decimal places.',
  },
  {
    value: 'currency',
    label: CUSTOM_METRIC_FORMAT_LABELS.currency,
    description: 'Display as a USD currency amount.',
  },
  {
    value: 'percentage',
    label: CUSTOM_METRIC_FORMAT_LABELS.percentage,
    description: 'Display as a percentage.',
  },
];

export const CUSTOM_METRIC_VARIABLES: CustomMetricVariableDefinition[] = [
  {
    key: 'totalQueries',
    label: 'totalQueries',
    description: 'Number of LLM queries executed in the timeframe.',
  },
  {
    key: 'totalResponses',
    label: 'totalResponses',
    description: 'Number of LLM responses generated in the timeframe.',
  },
  {
    key: 'totalCitations',
    label: 'totalCitations',
    description: 'Number of citations extracted across all responses.',
  },
  {
    key: 'totalCost',
    label: 'totalCost',
    description: 'Total LLM spend (USD) for the timeframe.',
  },
  {
    key: 'avgCostPerQuery',
    label: 'avgCostPerQuery',
    description: 'Average cost per query (USD).',
  },
  {
    key: 'avgLatencyMs',
    label: 'avgLatencyMs',
    description: 'Average latency per response in milliseconds.',
  },
  {
    key: 'totalTokens',
    label: 'totalTokens',
    description: 'Total tokens consumed across all responses.',
  },
  {
    key: 'avgTokensPerQuery',
    label: 'avgTokensPerQuery',
    description: 'Average tokens consumed per query.',
  },
  {
    key: 'verifiedCitations',
    label: 'verifiedCitations',
    description: 'Number of citations verified as valid.',
  },
  {
    key: 'verificationRate',
    label: 'verificationRate',
    description: 'Percentage of citations verified as valid (0-100).',
  },
  {
    key: 'costPerCitation',
    label: 'costPerCitation',
    description: 'Derived: totalCost / totalCitations.',
    derived: true,
  },
  {
    key: 'citationsPerQuery',
    label: 'citationsPerQuery',
    description: 'Derived: totalCitations / totalQueries.',
    derived: true,
  },
  {
    key: 'tokensPerResponse',
    label: 'tokensPerResponse',
    description: 'Derived: totalTokens / totalResponses.',
    derived: true,
  },
];

export const EMPTY_BASE_METRIC_CONTEXT: BaseMetricContext = {
  totalQueries: 0,
  totalResponses: 0,
  totalCitations: 0,
  totalCost: 0,
  avgCostPerQuery: 0,
  avgLatencyMs: 0,
  totalTokens: 0,
  avgTokensPerQuery: 0,
  verifiedCitations: 0,
  verificationRate: 0,
};

const parser = new Parser({ allowMemberAccess: false });

const numberFormatterCache = new Map<string, Intl.NumberFormat>();

function toFiniteNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (typeof value === 'bigint') {
    return Number(value);
  }

  if (value === null || value === undefined) {
    return 0;
  }

  return 0;
}

function camelToSnake(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .toLowerCase();
}

export function sanitizeBaseMetricContext(context: Partial<BaseMetricContext | Record<string, unknown>>): BaseMetricContext {
  return {
    totalQueries: toFiniteNumber(context.totalQueries),
    totalResponses: toFiniteNumber(context.totalResponses),
    totalCitations: toFiniteNumber(context.totalCitations),
    totalCost: toFiniteNumber(context.totalCost),
    avgCostPerQuery: toFiniteNumber(context.avgCostPerQuery),
    avgLatencyMs: toFiniteNumber(context.avgLatencyMs),
    totalTokens: toFiniteNumber(context.totalTokens),
    avgTokensPerQuery: toFiniteNumber(context.avgTokensPerQuery),
    verifiedCitations: toFiniteNumber(context.verifiedCitations),
    verificationRate: toFiniteNumber(context.verificationRate),
  };
}

export function buildCustomMetricVariables(context: BaseMetricContext): Record<string, number> {
  const sanitized = sanitizeBaseMetricContext(context);

  const derived = {
    costPerCitation:
      sanitized.totalCitations > 0 ? sanitized.totalCost / sanitized.totalCitations : 0,
    citationsPerQuery:
      sanitized.totalQueries > 0 ? sanitized.totalCitations / sanitized.totalQueries : 0,
    tokensPerResponse:
      sanitized.totalResponses > 0 ? sanitized.totalTokens / sanitized.totalResponses : 0,
  } as const;

  const variables: Record<string, number> = {};

  const combined = {
    ...sanitized,
    ...derived,
  } as Record<string, number>;

  for (const [key, value] of Object.entries(combined)) {
    const finiteValue = toFiniteNumber(value);
    variables[key] = finiteValue;
    variables[camelToSnake(key)] = finiteValue;
  }

  return variables;
}

export function evaluateCustomMetricExpression(
  expression: string,
  context: BaseMetricContext
): {
  value: number | null;
  error?: string;
  variables: Record<string, number>;
} {
  const trimmedExpression = expression.trim();
  const variables = buildCustomMetricVariables(context);

  if (!trimmedExpression) {
    return {
      value: null,
      error: 'Expression is required.',
      variables,
    };
  }

  try {
    const parsed = parser.parse(trimmedExpression);
    const result = parsed.evaluate(variables);

    if (typeof result !== 'number' || Number.isNaN(result) || !Number.isFinite(result)) {
      return {
        value: null,
        error: 'Expression did not evaluate to a finite number.',
        variables,
      };
    }

    return {
      value: result,
      variables,
    };
  } catch (error) {
    return {
      value: null,
      error: error instanceof Error ? error.message : 'Unable to evaluate expression.',
      variables,
    };
  }
}

export function validateCustomMetricSyntax(expression: string): {
  success: boolean;
  error?: string;
} {
  const trimmedExpression = expression.trim();

  if (!trimmedExpression) {
    return {
      success: false,
      error: 'Expression is required.',
    };
  }

  try {
    parser.parse(trimmedExpression);
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Invalid expression syntax.',
    };
  }
}

export function formatCustomMetricValue(
  value: number | null,
  format: CustomMetricFormat,
  decimalPlaces: number
): string {
  if (value === null || Number.isNaN(value) || !Number.isFinite(value)) {
    return '—';
  }

  if (format === 'currency') {
    const key = `currency-${decimalPlaces}`;
    if (!numberFormatterCache.has(key)) {
      numberFormatterCache.set(
        key,
        new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: decimalPlaces,
          maximumFractionDigits: decimalPlaces,
        })
      );
    }

    return numberFormatterCache.get(key)!.format(value);
  }

  if (format === 'percentage') {
    return `${value.toFixed(decimalPlaces)}%`;
  }

  const key = `number-${decimalPlaces}`;
  if (!numberFormatterCache.has(key)) {
    numberFormatterCache.set(
      key,
      new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimalPlaces,
      })
    );
  }

  return numberFormatterCache.get(key)!.format(value);
}

export function resolveTimeframeLabel(timeframe: CustomMetricTimeframe): string {
  return CUSTOM_METRIC_TIMEFRAME_LABELS[timeframe];
}


