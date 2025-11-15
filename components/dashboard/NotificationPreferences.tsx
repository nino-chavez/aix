'use client';

/**
 * Notification Preferences Component
 * Allows users to configure notification channels and type preferences
 * P1-027: Alert/Notification System
 * Stream 6: Notifications & Alerts
 */

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/lib/hooks/use-toast';
import { Bell, Mail, Webhook, Clock } from 'lucide-react';
import type { NotificationPreferences, NotificationType } from '@/lib/services/notification-service';

const NOTIFICATION_TYPES: Array<{
  type: NotificationType;
  label: string;
  description: string;
}> = [
  {
    type: 'query_complete',
    label: 'Query Complete',
    description: 'When an AI query finishes executing',
  },
  {
    type: 'query_failed',
    label: 'Query Failed',
    description: 'When an AI query fails to execute',
  },
  {
    type: 'brand_mention',
    label: 'Brand Mention',
    description: 'When your brand is mentioned in AI responses',
  },
  {
    type: 'citation_change',
    label: 'Citation Change',
    description: 'When citation patterns change significantly',
  },
  {
    type: 'competitive_update',
    label: 'Competitive Update',
    description: 'When competitor rankings change',
  },
  {
    type: 'cost_alert',
    label: 'Cost Alert',
    description: 'When API costs exceed thresholds',
  },
  {
    type: 'scheduled_report',
    label: 'Scheduled Report',
    description: 'When scheduled reports are ready',
  },
];

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
  'UTC',
];

interface NotificationPreferencesProps {
  userId: string;
  organizationId: string;
  onSave?: () => void;
}

export function NotificationPreferencesComponent({
  userId,
  organizationId,
  onSave,
}: NotificationPreferencesProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preferences, setPreferences] = useState<Partial<NotificationPreferences>>({
    emailEnabled: true,
    inAppEnabled: true,
    webhookEnabled: false,
    webhookUrl: '',
    quietHoursEnabled: false,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00',
    quietHoursTimezone: 'America/New_York',
    typePreferences: undefined,
  });
  const { toast } = useToast();

  useEffect(() => {
    loadPreferences();
  }, [userId, organizationId]);

  const loadPreferences = async () => {
    try {
      // TODO: Load preferences from server
      // For now, use defaults with all notification types enabled
      const defaultTypePreferences: Record<NotificationType, { enabled: boolean; channels: ('in_app' | 'email' | 'webhook')[] }> = {
        query_complete: { enabled: true, channels: ['in_app'] },
        query_failed: { enabled: true, channels: ['in_app', 'email'] },
        brand_mention: { enabled: true, channels: ['in_app', 'email'] },
        citation_change: { enabled: true, channels: ['in_app'] },
        competitive_update: { enabled: true, channels: ['in_app'] },
        cost_alert: { enabled: true, channels: ['in_app', 'email'] },
        scheduled_report: { enabled: true, channels: ['in_app', 'email'] },
      };

      setPreferences((prev) => ({
        ...prev,
        typePreferences: defaultTypePreferences,
      }));
    } catch (error) {
      console.error('Failed to load preferences:', error);
      toast({
        title: 'Error',
        description: 'Failed to load notification preferences',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // TODO: Save preferences to server
      console.log('Saving preferences:', preferences);

      toast({
        title: 'Preferences saved',
        description: 'Your notification preferences have been updated',
      });

      onSave?.();
    } catch (error) {
      console.error('Failed to save preferences:', error);
      toast({
        title: 'Error',
        description: 'Failed to save notification preferences',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleChannel = (notifType: NotificationType, channel: 'in_app' | 'email' | 'webhook') => {
    setPreferences((prev) => {
      const typePrefs = prev.typePreferences || {};
      const currentPrefs = typePrefs[notifType] || { enabled: true, channels: [] };
      const channels = currentPrefs.channels.includes(channel)
        ? currentPrefs.channels.filter((c) => c !== channel)
        : [...currentPrefs.channels, channel];

      return {
        ...prev,
        typePreferences: {
          ...typePrefs,
          [notifType]: {
            ...currentPrefs,
            channels,
          },
        },
      };
    });
  };

  const toggleTypeEnabled = (notifType: NotificationType) => {
    setPreferences((prev) => {
      const typePrefs = prev.typePreferences || {};
      const currentPrefs = typePrefs[notifType] || { enabled: true, channels: [] };

      return {
        ...prev,
        typePreferences: {
          ...typePrefs,
          [notifType]: {
            ...currentPrefs,
            enabled: !currentPrefs.enabled,
          },
        },
      };
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Channel Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
          <CardDescription>
            Choose how you want to receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="in-app">In-App Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Show notifications in the dashboard
                </p>
              </div>
            </div>
            <Switch
              id="in-app"
              checked={preferences.inAppEnabled}
              onCheckedChange={(checked) =>
                setPreferences((prev) => ({ ...prev, inAppEnabled: checked }))
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="email">Email Notifications</Label>
                <p className="text-sm text-muted-foreground">
                  Receive notifications via email
                </p>
              </div>
            </div>
            <Switch
              id="email"
              checked={preferences.emailEnabled}
              onCheckedChange={(checked) =>
                setPreferences((prev) => ({ ...prev, emailEnabled: checked }))
              }
            />
          </div>

          <Separator />

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Webhook className="h-5 w-5 text-muted-foreground" />
                <div>
                  <Label htmlFor="webhook">Webhook Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Send notifications to a webhook URL
                  </p>
                </div>
              </div>
              <Switch
                id="webhook"
                checked={preferences.webhookEnabled}
                onCheckedChange={(checked) =>
                  setPreferences((prev) => ({ ...prev, webhookEnabled: checked }))
                }
              />
            </div>
            {preferences.webhookEnabled && (
              <div className="ml-8">
                <Label htmlFor="webhook-url">Webhook URL</Label>
                <Input
                  id="webhook-url"
                  type="url"
                  placeholder="https://your-webhook-url.com/notifications"
                  value={preferences.webhookUrl}
                  onChange={(e) =>
                    setPreferences((prev) => ({ ...prev, webhookUrl: e.target.value }))
                  }
                  className="mt-1"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quiet Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Quiet Hours</CardTitle>
          <CardDescription>
            Pause notifications during specific hours
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label htmlFor="quiet-hours">Enable Quiet Hours</Label>
                <p className="text-sm text-muted-foreground">
                  Don't send notifications during these hours
                </p>
              </div>
            </div>
            <Switch
              id="quiet-hours"
              checked={preferences.quietHoursEnabled}
              onCheckedChange={(checked) =>
                setPreferences((prev) => ({ ...prev, quietHoursEnabled: checked }))
              }
            />
          </div>

          {preferences.quietHoursEnabled && (
            <div className="ml-8 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="quiet-start">Start Time</Label>
                  <Input
                    id="quiet-start"
                    type="time"
                    value={preferences.quietHoursStart}
                    onChange={(e) =>
                      setPreferences((prev) => ({
                        ...prev,
                        quietHoursStart: e.target.value,
                      }))
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="quiet-end">End Time</Label>
                  <Input
                    id="quiet-end"
                    type="time"
                    value={preferences.quietHoursEnd}
                    onChange={(e) =>
                      setPreferences((prev) => ({
                        ...prev,
                        quietHoursEnd: e.target.value,
                      }))
                    }
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <select
                  id="timezone"
                  value={preferences.quietHoursTimezone}
                  onChange={(e) =>
                    setPreferences((prev) => ({
                      ...prev,
                      quietHoursTimezone: e.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notification Type Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Types</CardTitle>
          <CardDescription>
            Choose which types of notifications you want to receive
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {NOTIFICATION_TYPES.map((notifType) => {
              const prefs = preferences.typePreferences?.[notifType.type] || {
                enabled: true,
                channels: [],
              };

              return (
                <div key={notifType.type} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>{notifType.label}</Label>
                      <p className="text-sm text-muted-foreground">
                        {notifType.description}
                      </p>
                    </div>
                    <Switch
                      checked={prefs.enabled}
                      onCheckedChange={() => toggleTypeEnabled(notifType.type)}
                    />
                  </div>

                  {prefs.enabled && (
                    <div className="ml-6 flex gap-4 text-sm">
                      {preferences.inAppEnabled && (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prefs.channels.includes('in_app')}
                            onChange={() => toggleChannel(notifType.type, 'in_app')}
                            className="rounded border-gray-300"
                          />
                          <span>In-App</span>
                        </label>
                      )}
                      {preferences.emailEnabled && (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prefs.channels.includes('email')}
                            onChange={() => toggleChannel(notifType.type, 'email')}
                            className="rounded border-gray-300"
                          />
                          <span>Email</span>
                        </label>
                      )}
                      {preferences.webhookEnabled && (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prefs.channels.includes('webhook')}
                            onChange={() => toggleChannel(notifType.type, 'webhook')}
                            className="rounded border-gray-300"
                          />
                          <span>Webhook</span>
                        </label>
                      )}
                    </div>
                  )}

                  <Separator />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Preferences'}
        </Button>
      </div>
    </div>
  );
}
