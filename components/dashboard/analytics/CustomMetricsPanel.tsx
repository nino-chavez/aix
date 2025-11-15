'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Cog,
  Edit3,
  LineChart,
  Plus,
  Trash2,
} from 'lucide-react';

import type { BaseMetricContext, CustomMetricFormat, CustomMetricTimeframe } from '@/lib/metrics/custom-metrics';
import {
  EMPTY_BASE_METRIC_CONTEXT,
  CUSTOM_METRIC_VARIABLES,
  CUSTOM_METRIC_FORMAT_OPTIONS,
  CUSTOM_METRIC_TIMEFRAME_OPTIONS,
  evaluateCustomMetricExpression,
  formatCustomMetricValue,
  resolveTimeframeLabel,
} from '@/lib/metrics/custom-metrics';
import {
  createCustomMetric,
  deleteCustomMetric,
  type CustomMetricInput,
  type CustomMetricValue,
  updateCustomMetric,
} from '@/app/actions/custom-metrics';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/lib/hooks/use-toast';

interface CustomMetricsPanelProps {
  metrics: CustomMetricValue[];
  contexts?: Record<CustomMetricTimeframe, BaseMetricContext>;
  availableVariables?: typeof CUSTOM_METRIC_VARIABLES;
  error?: string;
}

interface MetricFormState {
  id?: string;
  name: string;
  description: string;
  expression: string;
  timeframe: CustomMetricTimeframe;
  format: CustomMetricFormat;
  decimalPlaces: number;
}

const DEFAULT_FORM_STATE: MetricFormState = {
  name: '',
  description: '',
  expression: '',
  timeframe: '30d',
  format: 'number',
  decimalPlaces: 2,
};

export function CustomMetricsPanel({
  metrics,
  contexts = undefined,
  availableVariables = CUSTOM_METRIC_VARIABLES,
  error,
}: CustomMetricsPanelProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [formState, setFormState] = useState<MetricFormState | null>(null);
  const [metricPendingDelete, setMetricPendingDelete] = useState<CustomMetricValue | null>(null);

  const [isSaving, startSavingTransition] = useTransition();
  const [isDeleting, startDeletingTransition] = useTransition();

  const hasMetrics = metrics.length > 0;

  const activeContext: BaseMetricContext = formState
    ? contexts[formState.timeframe] ?? EMPTY_BASE_METRIC_CONTEXT
    : EMPTY_BASE_METRIC_CONTEXT;

  const expressionEvaluation = useMemo(() => {
    if (!formState) {
      return null;
    }

    return evaluateCustomMetricExpression(formState.expression, activeContext);
  }, [formState, activeContext]);

  const formattedPreviewValue = useMemo(() => {
    if (!formState || !expressionEvaluation) {
      return '—';
    }

    return formatCustomMetricValue(
      expressionEvaluation.value,
      formState.format,
      formState.decimalPlaces
    );
  }, [expressionEvaluation, formState]);

  const handleEditMetric = (metric: CustomMetricValue) => {
    setFormState({
      id: metric.id,
      name: metric.name,
      description: metric.description ?? '',
      expression: metric.expression,
      timeframe: metric.timeframe,
      format: metric.format,
      decimalPlaces: metric.decimalPlaces,
    });
    setIsSheetOpen(true);
  };

  const handleCreateMetric = () => {
    setFormState({ ...DEFAULT_FORM_STATE });
    setIsSheetOpen(true);
  };

  const resetSheetState = () => {
    setFormState(null);
    setMetricPendingDelete(null);
  };

  const handleSheetOpenChange = (open: boolean) => {
    setIsSheetOpen(open);
    if (!open) {
      resetSheetState();
    }
  };

  const handleInputChange = <K extends keyof MetricFormState>(key: K, value: MetricFormState[K]) => {
    setFormState((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const handleSaveMetric = () => {
    if (!formState) return;

    const payload: CustomMetricInput = {
      name: formState.name,
      description: formState.description,
      expression: formState.expression,
      timeframe: formState.timeframe,
      format: formState.format,
      decimalPlaces: formState.decimalPlaces,
    };

    startSavingTransition(async () => {
      const result = formState.id
        ? await updateCustomMetric(formState.id, payload)
        : await createCustomMetric(payload);

      if (!result.success) {
        toast({
          title: 'Unable to save metric',
          description: result.error || 'Check your expression and try again.',
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: formState.id ? 'Metric updated' : 'Metric created',
        description: formState.id
          ? 'Your custom metric has been updated.'
          : 'Your custom metric is ready to use.',
      });

      resetSheetState();
      router.refresh();
    });
  };

  const handleConfirmDelete = () => {
    if (!metricPendingDelete) return;

    startDeletingTransition(async () => {
      const result = await deleteCustomMetric(metricPendingDelete.id);

      if (!result.success) {
        toast({
          title: 'Unable to delete metric',
          description: result.error || 'Please try again later.',
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: 'Metric deleted',
        description: `${metricPendingDelete.name} was removed.`,
      });

      setMetricPendingDelete(null);
      router.refresh();
    });
  };

  return (
    <div className="rounded-lg border bg-card p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Cog className="h-5 w-5 text-primary-300" />
            Custom Metrics
          </h2>
          <p className="text-base text-zinc-300 leading-relaxed">
            Build organization-specific KPIs using analytics variables and reusable formulas.
          </p>
        </div>

        {/* Only show Manage Metrics button when metrics exist */}
        {hasMetrics && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="bg-brand-500 hover:bg-brand-600"
              onClick={() => setIsSheetOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Manage Metrics
            </Button>
          </div>
        )}
      </div>

      {/* Sheet for managing metrics - always available but triggered from button or empty state */}
      <Sheet open={isSheetOpen} onOpenChange={handleSheetOpenChange}>
        <SheetContent side="right" className="sm:max-w-xl space-y-6 overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Manage Custom Metrics</SheetTitle>
                <SheetDescription>
                  Configure derived KPIs by combining base analytics variables. Metrics become available across dashboards immediately.
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">Saved Metrics</h3>
                  <Button size="sm" onClick={handleCreateMetric}>
                    <Plus className="h-4 w-4 mr-2" />
                    New Metric
                  </Button>
                </div>

                {hasMetrics ? (
                  <div className="space-y-3">
                    {metrics.map((metric) => (
                      <div
                        key={metric.id}
                        className="rounded-md border border-white/10 bg-white/5 px-4 py-3"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-white">{metric.name}</p>
                              <Badge variant="outline" className="text-xs">
                                {resolveTimeframeLabel(metric.timeframe)}
                              </Badge>
                            </div>
                            <p className="text-xs text-white/60 mt-1 font-mono">
                              {metric.expression || '—'}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-white/80 hover:text-white"
                              onClick={() => handleEditMetric(metric)}
                            >
                              <Edit3 className="h-4 w-4" />
                              <span className="sr-only">Edit metric</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-400 hover:text-red-300"
                              onClick={() => setMetricPendingDelete(metric)}
                            >
                              <Trash2 className="h-4 w-4" />
                              <span className="sr-only">Delete metric</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-white/10 bg-white/5 px-4 py-6 text-center">
                    <p className="text-sm text-white/70">
                      No custom metrics yet. Create your first KPI to see team-specific insights.
                    </p>
                  </div>
                )}
              </div>

              {formState && (
                <div className="space-y-4 rounded-lg border border-white/10 bg-white/5 p-4">
                  <h3 className="text-base font-semibold text-white">
                    {formState.id ? 'Edit Metric' : 'New Metric'}
                  </h3>

                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="metric-name">Metric Name</Label>
                      <Input
                        id="metric-name"
                        placeholder="e.g. Cost per Valid Citation"
                        value={formState.name}
                        onChange={(event) => handleInputChange('name', event.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="metric-description">Description</Label>
                      <Textarea
                        id="metric-description"
                        placeholder="Optional context for your team"
                        value={formState.description}
                        onChange={(event) => handleInputChange('description', event.target.value)}
                        rows={2}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="metric-expression">Expression</Label>
                      <Textarea
                        id="metric-expression"
                        className="font-mono"
                        placeholder="Example: totalCost / verifiedCitations"
                        value={formState.expression}
                        onChange={(event) => handleInputChange('expression', event.target.value)}
                        rows={3}
                      />
                      <p className="text-xs text-white/60">
                        Use the analytics variables listed below to define your custom KPI.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-2">
                        <Label>Timeframe</Label>
                        <Select
                          value={formState.timeframe}
                          onValueChange={(value: CustomMetricTimeframe) => handleInputChange('timeframe', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {CUSTOM_METRIC_TIMEFRAME_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Format</Label>
                        <Select
                          value={formState.format}
                          onValueChange={(value: CustomMetricFormat) => handleInputChange('format', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {CUSTOM_METRIC_FORMAT_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="metric-decimals">Decimal Places</Label>
                        <Input
                          id="metric-decimals"
                          type="number"
                          min={0}
                          max={6}
                          value={formState.decimalPlaces}
                          onChange={(event) =>
                            handleInputChange('decimalPlaces', Number(event.target.value) || 0)
                          }
                        />
                      </div>
                    </div>

                    <div className="rounded-md border border-white/10 bg-black/30 p-3">
                      <p className="text-xs font-semibold text-white/80 uppercase tracking-wide">
                        Preview
                      </p>
                      <div className="mt-1 text-2xl font-semibold text-white">
                        {formattedPreviewValue}
                      </div>
                      {expressionEvaluation?.error && (
                        <p className="mt-2 text-xs text-red-300">
                          {expressionEvaluation.error}
                        </p>
                      )}
                      <p className="mt-3 text-xs text-white/60">
                        Calculated with {resolveTimeframeLabel(formState.timeframe)} data.
                      </p>
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setFormState(null)}
                        disabled={isSaving}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleSaveMetric} disabled={isSaving}>
                        {isSaving ? 'Saving…' : formState.id ? 'Update Metric' : 'Create Metric'}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-white">Available variables</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {availableVariables.map((variable) => (
                        <div
                          key={variable.key}
                          className="rounded border border-white/10 bg-black/20 px-3 py-2"
                        >
                          <p className="font-mono text-white">
                            {variable.label}
                          </p>
                          <p className="text-white/60 mt-1">
                            {variable.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
        </SheetContent>
      </Sheet>

      {error && (
        <div className="rounded-md border border-red-400/40 bg-red-500/10 p-4">
          <p className="text-sm text-red-200">{error}</p>
        </div>
      )}

      {hasMetrics ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map((metric) => (
            <CustomMetricCard key={metric.id} metric={metric} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={BarChart3}
          title="Define your first custom metric"
          description="Create KPIs tailored to your workflows and surface the insights that matter most to your team."
          action={{ label: 'Create Metric', onClick: handleCreateMetric }}
        />
      )}

      <AlertDialog open={!!metricPendingDelete} onOpenChange={(open) => !open && setMetricPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete custom metric</AlertDialogTitle>
            <AlertDialogDescription>
              {metricPendingDelete
                ? `Are you sure you want to delete “${metricPendingDelete.name}”? This action cannot be undone.`
                : 'Are you sure you want to delete this metric?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CustomMetricCard({ metric }: { metric: CustomMetricValue }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-5 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">{metric.name}</h3>
          {metric.description && (
            <p className="text-sm text-white/70 mt-1">{metric.description}</p>
          )}
        </div>
        <Badge variant="outline" className="text-xs">
          {resolveTimeframeLabel(metric.timeframe)}
        </Badge>
      </div>

      <div className="text-3xl font-semibold text-white flex items-center gap-2">
        <LineChart className="h-5 w-5 text-primary-300" />
        <span>{metric.formattedValue}</span>
      </div>

      {metric.error ? (
        <p className="text-xs text-red-300">
          Unable to evaluate: {metric.error}
        </p>
      ) : (
        <p className="text-xs text-white/60">
          Expression: <span className="font-mono">{metric.expression}</span>
        </p>
      )}
    </div>
  );
}


