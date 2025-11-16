'use server';

import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  CUSTOM_METRIC_VARIABLES,
  EMPTY_BASE_METRIC_CONTEXT,
  type BaseMetricContext,
  type CustomMetricFormat,
  type CustomMetricTimeframe,
  evaluateCustomMetricExpression,
  formatCustomMetricValue,
  sanitizeBaseMetricContext,
  validateCustomMetricSyntax,
} from '@/lib/metrics/custom-metrics';

export interface CustomMetricRecord {
  id: string;
  org_id: string;
  created_by: string;
  name: string;
  description: string | null;
  expression: string;
  timeframe: CustomMetricTimeframe;
  format: CustomMetricFormat;
  decimal_places: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomMetricInput {
  name: string;
  description?: string | null;
  expression: string;
  timeframe: CustomMetricTimeframe;
  format: CustomMetricFormat;
  decimalPlaces: number;
  isActive?: boolean;
}

export interface CustomMetricValue {
  id: string;
  name: string;
  description: string | null;
  expression: string;
  timeframe: CustomMetricTimeframe;
  format: CustomMetricFormat;
  decimalPlaces: number;
  value: number | null;
  formattedValue: string;
  error?: string;
  variables: Record<string, number>;
}

export interface GetCustomMetricsResult {
  success: boolean;
  data?: CustomMetricValue[];
  contexts?: Record<CustomMetricTimeframe, BaseMetricContext>;
  availableVariables: typeof CUSTOM_METRIC_VARIABLES;
  error?: string;
}

export interface MetricActionResult {
  success: boolean;
  error?: string;
}

type CustomMetricInsertPayload = {
  name: string;
  description?: string | null;
  expression: string;
  timeframe: CustomMetricTimeframe;
  format: CustomMetricFormat;
  decimal_places: number;
  is_active: boolean;
};

function resolveTimeframeRange(timeframe: CustomMetricTimeframe): { start: Date | null; end: Date } {
  const now = new Date();

  if (timeframe === 'all_time') {
    return { start: null, end: now };
  }

  const offsets: Record<Exclude<CustomMetricTimeframe, 'all_time'>, number> = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
  };

  const days = offsets[timeframe];
  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return { start, end: now };
}

async function fetchBaseMetricsForTimeframe(
  supabase: SupabaseClient,
  orgId: string,
  timeframe: CustomMetricTimeframe
): Promise<BaseMetricContext> {
  try {
    const { start, end } = resolveTimeframeRange(timeframe);
    const { data, error } = await supabase.rpc('get_org_metric_base', {
      p_org_id: orgId,
      p_start: start ? start.toISOString() : null,
      p_end: end ? end.toISOString() : null,
    });

    // Handle RPC function not existing (code 42883) or permission errors gracefully
    if (error) {
      // If RPC function doesn't exist, return empty context instead of throwing
      if (error.code === '42883' || error.message?.includes('does not exist')) {
        console.warn(`RPC function get_org_metric_base not available, returning empty context for ${timeframe}`);
        return { ...EMPTY_BASE_METRIC_CONTEXT };
      }
      // For other errors, log and return empty context rather than throwing
      console.error(`Failed to load base metrics for ${timeframe}:`, error);
      return { ...EMPTY_BASE_METRIC_CONTEXT };
    }

    if (!data || (Array.isArray(data) && data.length === 0)) {
      return { ...EMPTY_BASE_METRIC_CONTEXT };
    }

    const row = Array.isArray(data) ? data[0] : data;
    return sanitizeBaseMetricContext(row);
  } catch (error) {
    // Catch any unexpected errors and return empty context
    console.error(`Unexpected error fetching base metrics for ${timeframe}:`, error);
    return { ...EMPTY_BASE_METRIC_CONTEXT };
  }
}

function sanitizeInput(input: CustomMetricInput): CustomMetricInput {
  return {
    name: input.name.trim(),
    description: input.description?.trim() || null,
    expression: input.expression.trim(),
    timeframe: input.timeframe,
    format: input.format,
    decimalPlaces: Math.min(Math.max(Math.round(input.decimalPlaces), 0), 6),
    isActive: input.isActive ?? true,
  };
}

export async function getCustomMetricsWithValues(): Promise<GetCustomMetricsResult> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('custom_metrics')
      .select(
        'id, name, description, expression, timeframe, format, decimal_places, is_active, created_at, updated_at'
      )
      .eq('org_id', orgId)
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    const records = (data || []).map((record) => ({
      ...record,
      timeframe: record.timeframe as CustomMetricTimeframe,
      format: record.format as CustomMetricFormat,
      decimal_places: record.decimal_places ?? 2,
    }));

    if (records.length === 0) {
      return {
        success: true,
        data: [],
        contexts: {
          '7d': { ...EMPTY_BASE_METRIC_CONTEXT },
          '30d': { ...EMPTY_BASE_METRIC_CONTEXT },
          '90d': { ...EMPTY_BASE_METRIC_CONTEXT },
          all_time: { ...EMPTY_BASE_METRIC_CONTEXT },
        },
        availableVariables: CUSTOM_METRIC_VARIABLES,
      };
    }

    const uniqueTimeframes = Array.from(
      new Set(records.map((record) => record.timeframe as CustomMetricTimeframe))
    );

    const contexts: Record<CustomMetricTimeframe, BaseMetricContext> = {} as Record<
      CustomMetricTimeframe,
      BaseMetricContext
    >;

    for (const timeframe of uniqueTimeframes) {
      contexts[timeframe] = await fetchBaseMetricsForTimeframe(supabase, orgId, timeframe);
    }

    const evaluated = records.map<CustomMetricValue>((record) => {
      const timeframe = record.timeframe as CustomMetricTimeframe;
      const format = record.format as CustomMetricFormat;
      const decimalPlaces = record.decimal_places ?? 2;
      const context = contexts[timeframe] ?? EMPTY_BASE_METRIC_CONTEXT;
      const { value, error: evaluationError, variables } = evaluateCustomMetricExpression(
        record.expression,
        context
      );

      const formattedValue = formatCustomMetricValue(value, format, decimalPlaces);

      return {
        id: record.id,
        name: record.name,
        description: record.description,
        expression: record.expression,
        timeframe,
        format,
        decimalPlaces,
        value,
        formattedValue,
        error: evaluationError,
        variables,
      };
    });

    return {
      success: true,
      data: evaluated,
      contexts,
      availableVariables: CUSTOM_METRIC_VARIABLES,
    };
  } catch (error) {
    console.error('getCustomMetricsWithValues error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to load custom metrics.',
      availableVariables: CUSTOM_METRIC_VARIABLES,
    };
  }
}

export async function createCustomMetric(input: CustomMetricInput): Promise<MetricActionResult> {
  try {
    const sanitized = sanitizeInput(input);
    const syntaxCheck = validateCustomMetricSyntax(sanitized.expression);

    if (!syntaxCheck.success) {
      return {
        success: false,
        error: syntaxCheck.error || 'Invalid expression syntax.',
      };
    }

    const { orgId, userId, role } = await getUserOrgContext();

    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'You do not have permission to create custom metrics.',
      };
    }

    const supabase = await createClient();

    const payload: CustomMetricInsertPayload = {
      name: sanitized.name,
      description: sanitized.description,
      expression: sanitized.expression,
      timeframe: sanitized.timeframe,
      format: sanitized.format,
      decimal_places: sanitized.decimalPlaces,
      is_active: sanitized.isActive ?? true,
    };

    const { error } = await supabase.from('custom_metrics').insert({
      org_id: orgId,
      created_by: userId,
      ...payload,
    });

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath('/dashboard/analytics');

    return { success: true };
  } catch (error) {
    console.error('createCustomMetric error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create custom metric.',
    };
  }
}

export async function updateCustomMetric(
  metricId: string,
  input: CustomMetricInput
): Promise<MetricActionResult> {
  try {
    const sanitized = sanitizeInput(input);
    const syntaxCheck = validateCustomMetricSyntax(sanitized.expression);

    if (!syntaxCheck.success) {
      return {
        success: false,
        error: syntaxCheck.error || 'Invalid expression syntax.',
      };
    }

    const { orgId, role } = await getUserOrgContext();

    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'You do not have permission to update custom metrics.',
      };
    }

    const supabase = await createClient();

    const payload: CustomMetricInsertPayload = {
      name: sanitized.name,
      description: sanitized.description,
      expression: sanitized.expression,
      timeframe: sanitized.timeframe,
      format: sanitized.format,
      decimal_places: sanitized.decimalPlaces,
      is_active: sanitized.isActive ?? true,
    };

    const { error } = await supabase
      .from('custom_metrics')
      .update(payload)
      .eq('id', metricId)
      .eq('org_id', orgId);

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath('/dashboard/analytics');

    return { success: true };
  } catch (error) {
    console.error('updateCustomMetric error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update custom metric.',
    };
  }
}

export async function deleteCustomMetric(metricId: string): Promise<MetricActionResult> {
  try {
    const { orgId, role } = await getUserOrgContext();

    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'You do not have permission to delete custom metrics.',
      };
    }

    const supabase = await createClient();

    const { error } = await supabase
      .from('custom_metrics')
      .delete()
      .eq('id', metricId)
      .eq('org_id', orgId);

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath('/dashboard/analytics');

    return { success: true };
  } catch (error) {
    console.error('deleteCustomMetric error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete custom metric.',
    };
  }
}


