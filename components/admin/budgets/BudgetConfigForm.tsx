'use client';

import { useState } from 'react';
import { createBudget, updateBudget } from '@/app/actions/budget-management';
import type { Budget } from '@/app/actions/budget-management';
import { X, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

interface BudgetConfigFormProps {
  budget?: Budget;
  onSuccess?: () => void;
  onCancel?: () => void;
}

type Scope = 'organization' | 'workspace' | 'user' | 'provider';
type Period = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual';
type EnforcementMode = 'hard' | 'soft';
type Provider = 'claude' | 'gemini' | 'gpt4' | 'perplexity';

interface FormData {
  scope: Scope;
  scopeId?: string;
  provider?: Provider;
  period: Period;
  amountUsd: string;
  enforcementMode: EnforcementMode;
  alertAt50: boolean;
  alertAt80: boolean;
  alertAt90: boolean;
  alertAt100: boolean;
  emailAlerts: boolean;
  slackAlerts: boolean;
  slackWebhookUrl?: string;
}

export function BudgetConfigForm({ budget, onSuccess, onCancel }: BudgetConfigFormProps) {
  const isEdit = !!budget;

  const [formData, setFormData] = useState<FormData>({
    scope: budget?.scope as Scope || 'organization',
    scopeId: budget?.scopeId,
    provider: budget?.provider as Provider,
    period: budget?.period as Period || 'monthly',
    amountUsd: budget?.amountUsd?.toString() || '',
    enforcementMode: budget?.enforcementMode as EnforcementMode || 'soft',
    alertAt50: budget?.alertAt50 ?? true,
    alertAt80: budget?.alertAt80 ?? true,
    alertAt90: budget?.alertAt90 ?? true,
    alertAt100: budget?.alertAt100 ?? true,
    emailAlerts: budget?.emailAlerts ?? true,
    slackAlerts: budget?.slackAlerts ?? false,
    slackWebhookUrl: budget?.slackWebhookUrl,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Validate form
  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.amountUsd || parseFloat(formData.amountUsd) <= 0) {
      errors.amountUsd = 'Budget amount must be greater than 0';
    }

    if (formData.scope === 'provider' && !formData.provider) {
      errors.provider = 'Provider is required for provider-scoped budgets';
    }

    if (formData.scope !== 'organization' && !formData.scopeId) {
      errors.scopeId = 'Scope ID is required';
    }

    if (formData.slackAlerts && !formData.slackWebhookUrl) {
      errors.slackWebhookUrl = 'Slack webhook URL is required when Slack alerts are enabled';
    }

    if (!formData.alertAt50 && !formData.alertAt80 && !formData.alertAt90 && !formData.alertAt100) {
      errors.alerts = 'At least one alert threshold must be enabled';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const params = {
        scope: formData.scope,
        scopeId: formData.scope === 'organization' ? undefined : formData.scopeId,
        provider: formData.scope === 'provider' ? formData.provider : undefined,
        period: formData.period,
        amountUsd: parseFloat(formData.amountUsd),
        enforcementMode: formData.enforcementMode,
        alertAt50: formData.alertAt50,
        alertAt80: formData.alertAt80,
        alertAt90: formData.alertAt90,
        alertAt100: formData.alertAt100,
        emailAlerts: formData.emailAlerts,
        slackAlerts: formData.slackAlerts,
        slackWebhookUrl: formData.slackAlerts ? formData.slackWebhookUrl : undefined,
      };

      const result = isEdit
        ? await updateBudget({
            budgetId: budget.id,
            amountUsd: params.amountUsd,
            enforcementMode: params.enforcementMode,
            alertThresholds: {
              at50: params.alertAt50,
              at80: params.alertAt80,
              at90: params.alertAt90,
              at100: params.alertAt100,
            },
            emailAlerts: params.emailAlerts,
            slackAlerts: params.slackAlerts,
            slackWebhookUrl: params.slackWebhookUrl,
          })
        : await createBudget(params);

      if (result.success) {
        onSuccess?.();
      } else {
        setError(result.error || 'Failed to save budget');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear validation error for this field
    if (validationErrors[field]) {
      setValidationErrors((prev) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { [field]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-heading-lg font-semibold text-text-primary">
          {isEdit ? 'Edit Budget' : 'Create Budget'}
        </h2>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="p-2 hover:bg-background-secondary rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-text-secondary" />
          </button>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-lg border border-red-200 bg-red-50">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-body-md font-semibold text-red-900">Error</h4>
              <p className="text-body-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Scope Selection */}
      <div className="space-y-2">
        <label className="block text-body-sm font-medium text-text-primary">
          Budget Scope *
        </label>
        <select
          value={formData.scope}
          onChange={(e) => updateField('scope', e.target.value as Scope)}
          disabled={isEdit}
          className="w-full px-4 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-main disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="organization">🏢 Organization</option>
          <option value="workspace">📁 Workspace</option>
          <option value="user">👤 User</option>
          <option value="provider">🤖 Provider</option>
        </select>
        {isEdit && (
          <p className="text-body-xs text-text-secondary">
            Scope cannot be changed after creation
          </p>
        )}
      </div>

      {/* Provider Selection (for provider scope) */}
      {formData.scope === 'provider' && (
        <div className="space-y-2">
          <label className="block text-body-sm font-medium text-text-primary">
            Provider *
          </label>
          <select
            value={formData.provider || ''}
            onChange={(e) => updateField('provider', e.target.value as Provider)}
            disabled={isEdit}
            className="w-full px-4 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-main disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="">Select a provider</option>
            <option value="claude">Claude</option>
            <option value="gemini">Gemini</option>
            <option value="gpt4">GPT-4</option>
            <option value="perplexity">Perplexity</option>
          </select>
          {validationErrors.provider && (
            <p className="text-body-xs text-red-600">{validationErrors.provider}</p>
          )}
        </div>
      )}

      {/* Scope ID (for workspace and user scopes) */}
      {(formData.scope === 'workspace' || formData.scope === 'user') && (
        <div className="space-y-2">
          <label className="block text-body-sm font-medium text-text-primary">
            {formData.scope === 'workspace' ? 'Workspace ID' : 'User ID'} *
          </label>
          <input
            type="text"
            value={formData.scopeId || ''}
            onChange={(e) => updateField('scopeId', e.target.value)}
            disabled={isEdit}
            placeholder={`Enter ${formData.scope} UUID`}
            className="w-full px-4 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-main disabled:opacity-50 disabled:cursor-not-allowed"
          />
          {validationErrors.scopeId && (
            <p className="text-body-xs text-red-600">{validationErrors.scopeId}</p>
          )}
        </div>
      )}

      {/* Period Selection */}
      <div className="space-y-2">
        <label className="block text-body-sm font-medium text-text-primary">
          Budget Period *
        </label>
        <select
          value={formData.period}
          onChange={(e) => updateField('period', e.target.value as Period)}
          className="w-full px-4 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-main"
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
          <option value="annual">Annual</option>
        </select>
      </div>

      {/* Budget Amount */}
      <div className="space-y-2">
        <label className="block text-body-sm font-medium text-text-primary">
          Budget Amount (USD) *
        </label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary">
            $
          </span>
          <input
            type="number"
            step="0.01"
            min="0"
            value={formData.amountUsd}
            onChange={(e) => updateField('amountUsd', e.target.value)}
            placeholder="0.00"
            className="w-full pl-8 pr-4 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-main"
          />
        </div>
        {validationErrors.amountUsd && (
          <p className="text-body-xs text-red-600">{validationErrors.amountUsd}</p>
        )}
      </div>

      {/* Enforcement Mode */}
      <div className="space-y-3">
        <label className="block text-body-sm font-medium text-text-primary">
          Enforcement Mode *
        </label>
        <div className="space-y-3">
          <label className="flex items-start gap-3 p-4 rounded-lg border border-border-subtle hover:border-border-strong cursor-pointer transition-colors">
            <input
              type="radio"
              name="enforcementMode"
              value="soft"
              checked={formData.enforcementMode === 'soft'}
              onChange={(e) => updateField('enforcementMode', e.target.value as EnforcementMode)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <div className="text-body-md font-medium text-text-primary">Soft Limit</div>
              <div className="text-body-sm text-text-secondary mt-1">
                Warn users when budget is exceeded but allow queries to continue
              </div>
            </div>
          </label>
          <label className="flex items-start gap-3 p-4 rounded-lg border border-border-subtle hover:border-border-strong cursor-pointer transition-colors">
            <input
              type="radio"
              name="enforcementMode"
              value="hard"
              checked={formData.enforcementMode === 'hard'}
              onChange={(e) => updateField('enforcementMode', e.target.value as EnforcementMode)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <div className="text-body-md font-medium text-text-primary">Hard Limit</div>
              <div className="text-body-sm text-text-secondary mt-1">
                Block all queries when budget is exceeded until reset or increased
              </div>
            </div>
          </label>
        </div>
      </div>

      {/* Alert Thresholds */}
      <div className="space-y-3">
        <label className="block text-body-sm font-medium text-text-primary">
          Alert Thresholds
        </label>
        <div className="space-y-2">
          <label className="flex items-center gap-3 p-3 rounded-lg border border-border-subtle hover:border-border-strong cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.alertAt50}
              onChange={(e) => updateField('alertAt50', e.target.checked)}
            />
            <span className="text-body-sm text-text-primary">50% - Warning threshold</span>
          </label>
          <label className="flex items-center gap-3 p-3 rounded-lg border border-border-subtle hover:border-border-strong cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.alertAt80}
              onChange={(e) => updateField('alertAt80', e.target.checked)}
            />
            <span className="text-body-sm text-text-primary">80% - Caution threshold</span>
          </label>
          <label className="flex items-center gap-3 p-3 rounded-lg border border-border-subtle hover:border-border-strong cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.alertAt90}
              onChange={(e) => updateField('alertAt90', e.target.checked)}
            />
            <span className="text-body-sm text-text-primary">90% - Critical threshold</span>
          </label>
          <label className="flex items-center gap-3 p-3 rounded-lg border border-border-subtle hover:border-border-strong cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.alertAt100}
              onChange={(e) => updateField('alertAt100', e.target.checked)}
            />
            <span className="text-body-sm text-text-primary">100% - Exceeded threshold</span>
          </label>
        </div>
        {validationErrors.alerts && (
          <p className="text-body-xs text-red-600">{validationErrors.alerts}</p>
        )}
      </div>

      {/* Notification Channels */}
      <div className="space-y-3">
        <label className="block text-body-sm font-medium text-text-primary">
          Notification Channels
        </label>
        <div className="space-y-3">
          <label className="flex items-start gap-3 p-3 rounded-lg border border-border-subtle hover:border-border-strong cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.emailAlerts}
              onChange={(e) => updateField('emailAlerts', e.target.checked)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <div className="text-body-sm font-medium text-text-primary">Email Alerts</div>
              <div className="text-body-xs text-text-secondary mt-1">
                Send alerts to admin email address
              </div>
            </div>
          </label>
          <label className="flex items-start gap-3 p-3 rounded-lg border border-border-subtle hover:border-border-strong cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.slackAlerts}
              onChange={(e) => updateField('slackAlerts', e.target.checked)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <div className="text-body-sm font-medium text-text-primary">Slack Alerts</div>
              <div className="text-body-xs text-text-secondary mt-1">
                Send alerts to Slack channel via webhook
              </div>
            </div>
          </label>
        </div>
      </div>

      {/* Slack Webhook URL */}
      {formData.slackAlerts && (
        <div className="space-y-2 pl-9">
          <label className="block text-body-sm font-medium text-text-primary">
            Slack Webhook URL *
          </label>
          <input
            type="url"
            value={formData.slackWebhookUrl || ''}
            onChange={(e) => updateField('slackWebhookUrl', e.target.value)}
            placeholder="https://hooks.slack.com/services/..."
            className="w-full px-4 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-main"
          />
          {validationErrors.slackWebhookUrl && (
            <p className="text-body-xs text-red-600">{validationErrors.slackWebhookUrl}</p>
          )}
          <p className="text-body-xs text-text-secondary">
            Create a webhook in your Slack workspace settings
          </p>
        </div>
      )}

      {/* Form Actions */}
      <div className="flex items-center gap-3 pt-4 border-t border-border-subtle">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-6 py-2 rounded-lg border border-border-subtle bg-background-primary text-text-primary hover:bg-background-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2 rounded-lg bg-primary-main text-white hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {isEdit ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4" />
              {isEdit ? 'Update Budget' : 'Create Budget'}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
