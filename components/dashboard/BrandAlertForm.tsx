'use client';

/**
 * Brand Alert Form Component
 * Create and edit brand alerts
 * P1-021: Brand Alerts
 * Stream 6: Notifications & Alerts
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import { createBrandAlertAction, updateBrandAlertAction } from '@/app/actions/brand-alerts';
import type { BrandAlert } from '@/lib/services/brand-alert-service';
import { useToast } from '@/lib/hooks/use-toast';

const CHECK_FREQUENCIES = [
  { value: '15 minutes', label: 'Every 15 minutes' },
  { value: '30 minutes', label: 'Every 30 minutes' },
  { value: '1 hour', label: 'Every hour' },
  { value: '2 hours', label: 'Every 2 hours' },
  { value: '6 hours', label: 'Every 6 hours' },
  { value: '12 hours', label: 'Every 12 hours' },
  { value: '1 day', label: 'Daily' },
  { value: '1 week', label: 'Weekly' },
];

interface BrandAlertFormProps {
  organizationId: string;
  userId: string;
  alert?: BrandAlert;
  onSuccess?: (alert: BrandAlert) => void;
  onCancel?: () => void;
}

export function BrandAlertForm({
  organizationId,
  userId,
  alert,
  onSuccess,
  onCancel,
}: BrandAlertFormProps) {
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [brandKeywords, setBrandKeywords] = useState<string[]>([]);
  const [brandKeywordInput, setBrandKeywordInput] = useState('');
  const [competitorKeywords, setCompetitorKeywords] = useState<string[]>([]);
  const [competitorKeywordInput, setCompetitorKeywordInput] = useState('');
  const [triggerOnMention, setTriggerOnMention] = useState(true);
  const [triggerOnRankingChange, setTriggerOnRankingChange] = useState(true);
  const [triggerOnSentimentChange, setTriggerOnSentimentChange] = useState(false);
  const [minRankingChange, setMinRankingChange] = useState(1);
  const [checkFrequency, setCheckFrequency] = useState('1 hour');
  const { toast } = useToast();

  useEffect(() => {
    if (alert) {
      setName(alert.name);
      setDescription(alert.description || '');
      setBrandKeywords(alert.brandKeywords);
      setCompetitorKeywords(alert.competitorKeywords);
      setTriggerOnMention(alert.triggerOnMention);
      setTriggerOnRankingChange(alert.triggerOnRankingChange);
      setTriggerOnSentimentChange(alert.triggerOnSentimentChange);
      setMinRankingChange(alert.minRankingChange);
      setCheckFrequency(alert.checkFrequency);
    }
  }, [alert]);

  const handleAddBrandKeyword = () => {
    const keyword = brandKeywordInput.trim();
    if (keyword && !brandKeywords.includes(keyword)) {
      setBrandKeywords([...brandKeywords, keyword]);
      setBrandKeywordInput('');
    }
  };

  const handleRemoveBrandKeyword = (keyword: string) => {
    setBrandKeywords(brandKeywords.filter((k) => k !== keyword));
  };

  const handleAddCompetitorKeyword = () => {
    const keyword = competitorKeywordInput.trim();
    if (keyword && !competitorKeywords.includes(keyword)) {
      setCompetitorKeywords([...competitorKeywords, keyword]);
      setCompetitorKeywordInput('');
    }
  };

  const handleRemoveCompetitorKeyword = (keyword: string) => {
    setCompetitorKeywords(competitorKeywords.filter((k) => k !== keyword));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast({
        title: 'Validation error',
        description: 'Alert name is required',
        variant: 'destructive',
      });
      return;
    }

    if (brandKeywords.length === 0) {
      toast({
        title: 'Validation error',
        description: 'At least one brand keyword is required',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      let savedAlert: BrandAlert;

      if (alert) {
        // Update existing alert
        await updateBrandAlertAction(alert.id, {
          name,
          description,
          brandKeywords,
          competitorKeywords,
          triggerOnMention,
          triggerOnRankingChange,
          triggerOnSentimentChange,
          minRankingChange,
          checkFrequency,
        });
        savedAlert = { ...alert, name, description } as BrandAlert;
      } else {
        // Create new alert
        savedAlert = await createBrandAlertAction({
          organizationId,
          userId,
          name,
          description,
          brandKeywords,
          competitorKeywords,
          triggerOnMention,
          triggerOnRankingChange,
          triggerOnSentimentChange,
          minRankingChange,
          checkFrequency,
        });
      }

      toast({
        title: alert ? 'Alert updated' : 'Alert created',
        description: `${name} has been ${alert ? 'updated' : 'created'} successfully`,
      });

      onSuccess?.(savedAlert);
    } catch (error) {
      console.error('Failed to save alert:', error);
      toast({
        title: 'Error',
        description: 'Failed to save brand alert',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>{alert ? 'Edit Brand Alert' : 'Create Brand Alert'}</CardTitle>
          <CardDescription>
            Monitor brand mentions and ranking changes in AI responses
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Alert Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Main Brand Monitoring"
                className="mt-1"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description of this alert"
                className="mt-1"
                rows={2}
              />
            </div>
          </div>

          {/* Brand Keywords */}
          <div>
            <Label>Brand Keywords *</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Add keywords to identify your brand in AI responses
            </p>
            <div className="flex gap-2">
              <Input
                value={brandKeywordInput}
                onChange={(e) => setBrandKeywordInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBrandKeyword();
                  }
                }}
                placeholder="Enter a brand keyword"
              />
              <Button type="button" onClick={handleAddBrandKeyword}>
                Add
              </Button>
            </div>
            {brandKeywords.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {brandKeywords.map((keyword) => (
                  <Badge key={keyword} variant="secondary">
                    {keyword}
                    <button
                      type="button"
                      onClick={() => handleRemoveBrandKeyword(keyword)}
                      className="ml-2 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Competitor Keywords */}
          <div>
            <Label>Competitor Keywords</Label>
            <p className="text-sm text-muted-foreground mb-2">
              Add keywords to track competitor mentions (optional)
            </p>
            <div className="flex gap-2">
              <Input
                value={competitorKeywordInput}
                onChange={(e) => setCompetitorKeywordInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCompetitorKeyword();
                  }
                }}
                placeholder="Enter a competitor keyword"
              />
              <Button type="button" onClick={handleAddCompetitorKeyword}>
                Add
              </Button>
            </div>
            {competitorKeywords.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {competitorKeywords.map((keyword) => (
                  <Badge key={keyword} variant="outline">
                    {keyword}
                    <button
                      type="button"
                      onClick={() => handleRemoveCompetitorKeyword(keyword)}
                      className="ml-2 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Alert Triggers */}
          <div className="space-y-4">
            <Label>Alert Triggers</Label>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="trigger-mention" className="font-normal">
                    New brand mentions
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Alert when your brand is mentioned for the first time
                  </p>
                </div>
                <Switch
                  id="trigger-mention"
                  checked={triggerOnMention}
                  onCheckedChange={setTriggerOnMention}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="trigger-ranking" className="font-normal">
                    Ranking changes
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Alert when your brand ranking changes
                  </p>
                </div>
                <Switch
                  id="trigger-ranking"
                  checked={triggerOnRankingChange}
                  onCheckedChange={setTriggerOnRankingChange}
                />
              </div>

              {triggerOnRankingChange && (
                <div className="ml-6">
                  <Label htmlFor="min-ranking">Minimum ranking change</Label>
                  <Input
                    id="min-ranking"
                    type="number"
                    min="1"
                    value={minRankingChange}
                    onChange={(e) => setMinRankingChange(parseInt(e.target.value) || 1)}
                    className="mt-1 w-32"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Alert only if ranking changes by at least this many positions
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="trigger-sentiment" className="font-normal">
                    Sentiment changes
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Alert when sentiment about your brand changes (experimental)
                  </p>
                </div>
                <Switch
                  id="trigger-sentiment"
                  checked={triggerOnSentimentChange}
                  onCheckedChange={setTriggerOnSentimentChange}
                />
              </div>
            </div>
          </div>

          {/* Check Frequency */}
          <div>
            <Label htmlFor="frequency">Check Frequency</Label>
            <select
              id="frequency"
              value={checkFrequency}
              onChange={(e) => setCheckFrequency(e.target.value)}
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            >
              {CHECK_FREQUENCIES.map((freq) => (
                <option key={freq.value} value={freq.value}>
                  {freq.label}
                </option>
              ))}
            </select>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-2 pt-4">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : alert ? 'Update Alert' : 'Create Alert'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
