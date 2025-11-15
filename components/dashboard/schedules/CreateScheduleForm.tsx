'use client';

/**
 * Create Schedule Form Component
 * Form for creating a new scheduled query execution
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSchedule, type CreateScheduleRequest } from '@/app/actions/schedules';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/lib/hooks/use-toast';
import Link from 'next/link';
import type { LLMProvider } from '@/lib/api/llm-client-base';

interface CreateScheduleFormProps {
  availableProviders: LLMProvider[];
}

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

export function CreateScheduleForm({ availableProviders }: CreateScheduleFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreateScheduleRequest>({
    name: '',
    description: '',
    providers: [],
    frequency: 'daily',
    timeOfDay: '09:00',
    timezone: 'UTC',
    notifyOnComplete: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a schedule name',
        variant: 'destructive',
      });
      return;
    }

    if (formData.providers.length === 0) {
      toast({
        title: 'Error',
        description: 'Please select at least one provider',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const result = await createSchedule(formData);
      if (result.success) {
        toast({
          title: 'Schedule created',
          description: 'Your schedule has been created successfully',
        });
        router.push('/dashboard/schedules');
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create schedule',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create schedule',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleProvider = (provider: LLMProvider) => {
    setFormData((prev) => ({
      ...prev,
      providers: prev.providers.includes(provider)
        ? prev.providers.filter((p) => p !== provider)
        : [...prev.providers, provider],
    }));
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Link href="/dashboard/schedules">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <CardTitle>Create Schedule</CardTitle>
              <CardDescription>
                Configure a recurring schedule for query executions
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Schedule Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Daily Morning Queries"
                required
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
              />
            </div>
          </div>

          {/* Providers */}
          <div>
            <Label>Providers *</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {availableProviders.map((provider) => (
                <div key={provider} className="flex items-center space-x-2">
                  <Checkbox
                    id={provider}
                    checked={formData.providers.includes(provider)}
                    onCheckedChange={() => toggleProvider(provider)}
                  />
                  <Label
                    htmlFor={provider}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {PROVIDER_LABELS[provider]}
                  </Label>
                </div>
              ))}
            </div>
            {availableProviders.length === 0 && (
              <p className="text-sm text-muted-foreground mt-2">
                No providers configured. Please configure API keys first.
              </p>
            )}
          </div>

          {/* Schedule Configuration */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="frequency">Frequency *</Label>
              <Select
                value={formData.frequency}
                onValueChange={(value: 'daily' | 'weekly' | 'monthly' | 'custom') =>
                  setFormData({ ...formData, frequency: value })
                }
              >
                <SelectTrigger id="frequency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="custom">Custom (Cron)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.frequency === 'weekly' && (
              <div>
                <Label htmlFor="dayOfWeek">Day of Week</Label>
                <Select
                  value={formData.dayOfWeek?.toString() || '0'}
                  onValueChange={(value) =>
                    setFormData({ ...formData, dayOfWeek: parseInt(value) })
                  }
                >
                  <SelectTrigger id="dayOfWeek">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Sunday</SelectItem>
                    <SelectItem value="1">Monday</SelectItem>
                    <SelectItem value="2">Tuesday</SelectItem>
                    <SelectItem value="3">Wednesday</SelectItem>
                    <SelectItem value="4">Thursday</SelectItem>
                    <SelectItem value="5">Friday</SelectItem>
                    <SelectItem value="6">Saturday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {formData.frequency === 'monthly' && (
              <div>
                <Label htmlFor="dayOfMonth">Day of Month</Label>
                <Input
                  id="dayOfMonth"
                  type="number"
                  min="1"
                  max="31"
                  value={formData.dayOfMonth || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      dayOfMonth: e.target.value ? parseInt(e.target.value) : undefined,
                    })
                  }
                  placeholder="1-31"
                />
              </div>
            )}

            <div>
              <Label htmlFor="timeOfDay">Time of Day *</Label>
              <Input
                id="timeOfDay"
                type="time"
                value={formData.timeOfDay}
                onChange={(e) => setFormData({ ...formData, timeOfDay: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="timezone">Timezone</Label>
              <Input
                id="timezone"
                value={formData.timezone}
                onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                placeholder="UTC"
              />
            </div>
          </div>

          {/* Notifications */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="notifyOnComplete"
              checked={formData.notifyOnComplete}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, notifyOnComplete: checked === true })
              }
            />
            <Label htmlFor="notifyOnComplete" className="text-sm font-normal cursor-pointer">
              Notify on completion
            </Label>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-4">
            <Link href="/dashboard/schedules">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Schedule'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

