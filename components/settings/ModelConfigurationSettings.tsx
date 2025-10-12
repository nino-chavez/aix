'use client';

/**
 * Model Configuration Settings Component
 * Allows users to configure AI models per feature
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getModelConfiguration,
  getAvailableModels,
  updateFeatureModel,
  resetFeatureToDefault,
  type FeatureType,
} from '@/app/actions/model-config';
import { Loader2, CheckCircle2, AlertCircle, Info, DollarSign, Zap, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ModelConfigurationService } from '@/lib/services/model-configuration-service';

interface ModelConfig {
  id: string;
  org_id: string;
  query_generation_model: string | null;
  narrative_extraction_model: string | null;
  brand_analysis_model: string | null;
  query_recommendations_model: string | null;
  nl_query_parsing_model: string | null;
  prompt_quality_model: string | null;
  default_model: string;
}

interface AvailableModel {
  model_id: string;
  model_name: string;
  provider: string;
  description: string | null;
  input_cost: number;
  output_cost: number;
  is_recommended: boolean;
  has_api_key: boolean;
}

const FEATURES: { key: FeatureType; label: string; description: string }[] = [
  {
    key: 'query_generation',
    label: 'Query Generation',
    description: 'Generate search queries from URLs and content',
  },
  {
    key: 'narrative_extraction',
    label: 'Narrative Extraction',
    description: 'Extract narratives and themes from search results',
  },
  {
    key: 'brand_analysis',
    label: 'Brand Analysis',
    description: 'Analyze brand mentions and sentiment',
  },
  {
    key: 'query_recommendations',
    label: 'Query Recommendations',
    description: 'AI-powered query suggestions',
  },
  {
    key: 'nl_query_parsing',
    label: 'Natural Language Parsing',
    description: 'Parse natural language to structured filters',
  },
  {
    key: 'prompt_quality',
    label: 'Prompt Quality',
    description: 'Assess and improve prompt quality',
  },
];

export function ModelConfigurationSettings() {
  const [config, setConfig] = useState<ModelConfig | null>(null);
  const [availableModels, setAvailableModels] = useState<AvailableModel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Load configuration and available models
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [configResult, modelsResult] = await Promise.all([
        getModelConfiguration(),
        getAvailableModels(),
      ]);

      if (!configResult.success) {
        throw new Error(configResult.error || 'Failed to load configuration');
      }

      if (!modelsResult.success) {
        throw new Error(modelsResult.error || 'Failed to load available models');
      }

      setConfig(configResult.data as ModelConfig);
      setAvailableModels(modelsResult.data as AvailableModel[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateModel = async (feature: FeatureType | 'default', modelId: string) => {
    setIsSaving(feature);
    setError(null);
    setSuccess(null);

    try {
      const result = await updateFeatureModel(feature, modelId);

      if (!result.success) {
        throw new Error(result.error || 'Failed to update model');
      }

      setSuccess(`Updated ${ModelConfigurationService.getFeatureLabel(feature as FeatureType)} model`);

      // Reload config
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update model');
    } finally {
      setIsSaving(null);
    }
  };

  const handleReset = async (feature: FeatureType) => {
    setIsSaving(feature);
    setError(null);
    setSuccess(null);

    try {
      const result = await resetFeatureToDefault(feature);

      if (!result.success) {
        throw new Error(result.error || 'Failed to reset model');
      }

      setSuccess(`Reset ${ModelConfigurationService.getFeatureLabel(feature)} to default`);

      // Reload config
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset model');
    } finally {
      setIsSaving(null);
    }
  };

  const getModelForFeature = (feature: FeatureType): string => {
    if (!config) return '';
    const featureModel = config[`${feature}_model` as keyof ModelConfig];
    return (featureModel as string | null) || config.default_model;
  };

  const getModelDetails = (modelId: string): AvailableModel | undefined => {
    return availableModels.find((m) => m.model_id === modelId);
  };

  const formatCost = (input: number, output: number): string => {
    return `$${input.toFixed(2)}/$${output.toFixed(2)} per 1M tokens`;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">Loading model configuration...</p>
        </CardContent>
      </Card>
    );
  }

  if (!config) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <AlertCircle className="h-8 w-8 mx-auto text-destructive mb-4" />
          <p className="text-sm text-muted-foreground">Failed to load configuration</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Status Messages */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Info Alert */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Configure which AI models to use for each feature. Models with a key icon have API keys configured.
          You can optimize costs by using faster, cheaper models for high-volume features.
        </AlertDescription>
      </Alert>

      {/* Default Model */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Default Model
          </CardTitle>
          <CardDescription>
            Fallback model used when no feature-specific model is configured
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Select
              value={config.default_model}
              onValueChange={(value) => handleUpdateModel('default', value)}
              disabled={isSaving === 'default'}
            >
              <SelectTrigger className="w-full max-w-md">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableModels.map((model) => (
                  <SelectItem key={model.model_id} value={model.model_id}>
                    <div className="flex items-center gap-2">
                      {model.model_name}
                      {!model.has_api_key && (
                        <Badge variant="outline" className="text-xs">
                          No API Key
                        </Badge>
                      )}
                      {model.is_recommended && (
                        <Badge variant="secondary" className="text-xs">
                          Recommended
                        </Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isSaving === 'default' && <Loader2 className="h-4 w-4 animate-spin" />}
          </div>

          {/* Show current model details */}
          {(() => {
            const modelDetails = getModelDetails(config.default_model);
            return modelDetails ? (
              <div className="mt-4 p-4 bg-muted rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{modelDetails.model_name}</span>
                  <Badge variant="outline">{modelDetails.provider}</Badge>
                </div>
                {modelDetails.description && (
                  <p className="text-xs text-muted-foreground">{modelDetails.description}</p>
                )}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <DollarSign className="h-3 w-3" />
                  {formatCost(modelDetails.input_cost, modelDetails.output_cost)}
                </div>
              </div>
            ) : null;
          })()}
        </CardContent>
      </Card>

      {/* Feature-Specific Models */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Feature-Specific Models</h3>

        {FEATURES.map((feature) => {
          const currentModel = getModelForFeature(feature.key);
          const modelDetails = getModelDetails(currentModel);
          const isCustom = config[`${feature.key}_model` as keyof ModelConfig] !== null;

          return (
            <Card key={feature.key}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">{feature.label}</CardTitle>
                    <CardDescription className="text-sm">{feature.description}</CardDescription>
                  </div>
                  {isCustom && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleReset(feature.key)}
                      disabled={isSaving === feature.key}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Reset
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Select
                    value={currentModel}
                    onValueChange={(value) => handleUpdateModel(feature.key, value)}
                    disabled={isSaving === feature.key}
                  >
                    <SelectTrigger className="w-full max-w-md">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableModels.map((model) => (
                        <SelectItem key={model.model_id} value={model.model_id}>
                          <div className="flex items-center gap-2">
                            {model.model_name}
                            {!model.has_api_key && (
                              <Badge variant="outline" className="text-xs">
                                No API Key
                              </Badge>
                            )}
                            {model.is_recommended && (
                              <Badge variant="secondary" className="text-xs">
                                Recommended
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isSaving === feature.key && <Loader2 className="h-4 w-4 animate-spin" />}
                </div>

                {/* Show current model details */}
                {modelDetails && (
                  <div className="mt-4 p-4 bg-muted rounded-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{modelDetails.model_name}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{modelDetails.provider}</Badge>
                        {isCustom && (
                          <Badge variant="secondary" className="text-xs">
                            Custom
                          </Badge>
                        )}
                      </div>
                    </div>
                    {modelDetails.description && (
                      <p className="text-xs text-muted-foreground">{modelDetails.description}</p>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <DollarSign className="h-3 w-3" />
                      {formatCost(modelDetails.input_cost, modelDetails.output_cost)}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
