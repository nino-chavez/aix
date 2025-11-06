# Stream 6: Notifications & Alerts

**Status:** Planning
**Priority:** P1 (High Priority)
**Estimated Duration:** 3-4 days
**Dependencies:** None (but enables ongoing monitoring use case)
**Assigned Agent:** Agent 6

## Overview

Stream 6 implements a comprehensive notification and alert system for AIQ, enabling users to receive proactive notifications about brand mentions, query status changes, and competitive intelligence updates.

## Features in Stream

### P1-027: Alert/Notification System
- **Priority:** P1
- **Complexity:** High (8-12 hours)
- **Impact:** High - Users must manually check status without notifications

### P1-021: Brand Alerts
- **Priority:** P1
- **Complexity:** Medium (4-6 hours)
- **Impact:** High - Users miss important brand mentions
- **Dependency:** Requires P1-027 (Alert System foundation)

## Implementation Plan

### Day 1-2: Core Notification System (P1-027)

#### Database Schema
```sql
-- Notification channels
CREATE TYPE notification_channel AS ENUM ('in_app', 'email', 'webhook');
CREATE TYPE notification_priority AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'read', 'failed');

-- Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Notification details
  type TEXT NOT NULL, -- 'query_complete', 'query_failed', 'brand_mention', 'citation_change', etc.
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority notification_priority DEFAULT 'medium',

  -- Channels
  channels notification_channel[] DEFAULT '{in_app}',
  status notification_status DEFAULT 'pending',

  -- Related entities
  related_entity_type TEXT, -- 'query', 'batch', 'schedule', 'brand_alert'
  related_entity_id UUID,
  action_url TEXT, -- Deep link to related entity

  -- Metadata
  metadata JSONB DEFAULT '{}',

  -- Timestamps
  sent_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notification preferences per user
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Channel preferences
  email_enabled BOOLEAN DEFAULT true,
  in_app_enabled BOOLEAN DEFAULT true,
  webhook_enabled BOOLEAN DEFAULT false,
  webhook_url TEXT,

  -- Notification type preferences (JSONB for flexibility)
  type_preferences JSONB DEFAULT '{
    "query_complete": {"enabled": true, "channels": ["in_app", "email"]},
    "query_failed": {"enabled": true, "channels": ["in_app", "email"]},
    "brand_mention": {"enabled": true, "channels": ["in_app", "email"]},
    "citation_change": {"enabled": true, "channels": ["in_app"]},
    "competitive_update": {"enabled": true, "channels": ["in_app"]},
    "cost_alert": {"enabled": true, "channels": ["in_app", "email"]},
    "scheduled_report": {"enabled": true, "channels": ["in_app", "email"]}
  }',

  -- Quiet hours
  quiet_hours_enabled BOOLEAN DEFAULT false,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  quiet_hours_timezone TEXT DEFAULT 'UTC',

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, organization_id)
);

-- RLS policies
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
  ON public.notifications
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" -- For marking as read
  ON public.notifications
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own notification preferences"
  ON public.notification_preferences
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notification preferences"
  ON public.notification_preferences
  FOR ALL
  USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_notifications_user ON public.notifications(user_id);
CREATE INDEX idx_notifications_status ON public.notifications(status);
CREATE INDEX idx_notifications_created ON public.notifications(created_at DESC);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, read_at) WHERE read_at IS NULL;
CREATE INDEX idx_notification_prefs_user ON public.notification_preferences(user_id);

-- Function to mark notification as read
CREATE OR REPLACE FUNCTION mark_notification_read(notification_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.notifications
  SET
    status = 'read',
    read_at = NOW(),
    updated_at = NOW()
  WHERE id = notification_id AND auth.uid() = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark all notifications as read
CREATE OR REPLACE FUNCTION mark_all_notifications_read(p_user_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.notifications
  SET
    status = 'read',
    read_at = NOW(),
    updated_at = NOW()
  WHERE user_id = p_user_id AND read_at IS NULL AND auth.uid() = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

#### Notification Service
```typescript
// lib/services/notification-service.ts
import { createClient } from '@/lib/supabase/server';
import { sendEmail } from '@/lib/email/resend-client';

export type NotificationType =
  | 'query_complete'
  | 'query_failed'
  | 'brand_mention'
  | 'citation_change'
  | 'competitive_update'
  | 'cost_alert'
  | 'scheduled_report';

export type NotificationChannel = 'in_app' | 'email' | 'webhook';
export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Notification {
  id: string;
  organizationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  channels: NotificationChannel[];
  status: 'pending' | 'sent' | 'read' | 'failed';
  relatedEntityType?: string;
  relatedEntityId?: string;
  actionUrl?: string;
  metadata: Record<string, any>;
  sentAt?: string;
  readAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationPreferences {
  userId: string;
  organizationId: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  webhookEnabled: boolean;
  webhookUrl?: string;
  typePreferences: Record<NotificationType, {
    enabled: boolean;
    channels: NotificationChannel[];
  }>;
  quietHoursEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  quietHoursTimezone: string;
}

/**
 * Create and send a notification
 */
export async function createNotification(params: {
  organizationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority?: NotificationPriority;
  relatedEntityType?: string;
  relatedEntityId?: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}): Promise<Notification> {
  const supabase = await createClient();

  // Get user's notification preferences
  const preferences = await getNotificationPreferences(params.userId, params.organizationId);

  if (!preferences) {
    throw new Error('Notification preferences not found');
  }

  // Check if this notification type is enabled
  const typePrefs = preferences.typePreferences[params.type];
  if (!typePrefs || !typePrefs.enabled) {
    console.log(`Notification type ${params.type} is disabled for user ${params.userId}`);
    return {} as Notification; // Skip notification
  }

  // Determine channels based on preferences
  const channels = typePrefs.channels.filter(channel => {
    if (channel === 'email') return preferences.emailEnabled;
    if (channel === 'in_app') return preferences.inAppEnabled;
    if (channel === 'webhook') return preferences.webhookEnabled;
    return false;
  });

  if (channels.length === 0) {
    console.log(`No enabled channels for notification type ${params.type}`);
    return {} as Notification;
  }

  // Check quiet hours
  if (preferences.quietHoursEnabled && isInQuietHours(preferences)) {
    console.log(`User ${params.userId} is in quiet hours, delaying notification`);
    // Queue for later delivery
  }

  // Create notification record
  const { data: notification, error } = await supabase
    .from('notifications')
    .insert({
      organization_id: params.organizationId,
      user_id: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      priority: params.priority || 'medium',
      channels,
      related_entity_type: params.relatedEntityType,
      related_entity_id: params.relatedEntityId,
      action_url: params.actionUrl,
      metadata: params.metadata || {},
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;

  // Send via enabled channels
  await sendNotificationViaChannels(notification, channels, preferences);

  return transformNotification(notification);
}

/**
 * Send notification via configured channels
 */
async function sendNotificationViaChannels(
  notification: any,
  channels: NotificationChannel[],
  preferences: NotificationPreferences
): Promise<void> {
  const promises: Promise<void>[] = [];

  // In-app notification (stored in DB, already done)
  if (channels.includes('in_app')) {
    // Update status to sent
    promises.push(updateNotificationStatus(notification.id, 'sent'));
  }

  // Email notification
  if (channels.includes('email')) {
    promises.push(sendEmailNotification(notification, preferences));
  }

  // Webhook notification
  if (channels.includes('webhook') && preferences.webhookUrl) {
    promises.push(sendWebhookNotification(notification, preferences.webhookUrl));
  }

  await Promise.allSettled(promises);
}

/**
 * Send email notification
 */
async function sendEmailNotification(
  notification: any,
  preferences: NotificationPreferences
): Promise<void> {
  try {
    // Get user email
    const supabase = await createClient();
    const { data: user } = await supabase.auth.admin.getUserById(preferences.userId);

    if (!user?.email) {
      console.error('User email not found');
      return;
    }

    await sendEmail({
      to: user.email,
      subject: notification.title,
      html: `
        <h2>${notification.title}</h2>
        <p>${notification.message}</p>
        ${notification.action_url ? `<p><a href="${notification.action_url}">View Details</a></p>` : ''}
      `,
    });
  } catch (error) {
    console.error('Failed to send email notification:', error);
  }
}

/**
 * Send webhook notification
 */
async function sendWebhookNotification(
  notification: any,
  webhookUrl: string
): Promise<void> {
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: notification.type,
        title: notification.title,
        message: notification.message,
        priority: notification.priority,
        actionUrl: notification.action_url,
        metadata: notification.metadata,
        createdAt: notification.created_at,
      }),
    });
  } catch (error) {
    console.error('Failed to send webhook notification:', error);
  }
}

/**
 * Get user's notification preferences
 */
export async function getNotificationPreferences(
  userId: string,
  organizationId: string
): Promise<NotificationPreferences | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // No preferences found, create default
      return await createDefaultPreferences(userId, organizationId);
    }
    throw error;
  }

  return transformPreferences(data);
}

/**
 * Create default notification preferences
 */
async function createDefaultPreferences(
  userId: string,
  organizationId: string
): Promise<NotificationPreferences> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('notification_preferences')
    .insert({
      user_id: userId,
      organization_id: organizationId,
    })
    .select()
    .single();

  if (error) throw error;

  return transformPreferences(data);
}

/**
 * Update notification preferences
 */
export async function updateNotificationPreferences(
  userId: string,
  organizationId: string,
  updates: Partial<NotificationPreferences>
): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from('notification_preferences')
    .update({
      email_enabled: updates.emailEnabled,
      in_app_enabled: updates.inAppEnabled,
      webhook_enabled: updates.webhookEnabled,
      webhook_url: updates.webhookUrl,
      type_preferences: updates.typePreferences,
      quiet_hours_enabled: updates.quietHoursEnabled,
      quiet_hours_start: updates.quietHoursStart,
      quiet_hours_end: updates.quietHoursEnd,
      quiet_hours_timezone: updates.quietHoursTimezone,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('organization_id', organizationId);
}

/**
 * Get notifications for a user
 */
export async function getNotifications(
  userId: string,
  options?: {
    limit?: number;
    unreadOnly?: boolean;
    type?: NotificationType;
  }
): Promise<Notification[]> {
  const supabase = await createClient();

  let query = supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (options?.unreadOnly) {
    query = query.is('read_at', null);
  }

  if (options?.type) {
    query = query.eq('type', options.type);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;

  if (error) throw error;

  return data.map(transformNotification);
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(notificationId: string): Promise<void> {
  const supabase = await createClient();

  await supabase.rpc('mark_notification_read', {
    notification_id: notificationId,
  });
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsRead(userId: string): Promise<void> {
  const supabase = await createClient();

  await supabase.rpc('mark_all_notifications_read', {
    p_user_id: userId,
  });
}

/**
 * Check if current time is in quiet hours
 */
function isInQuietHours(preferences: NotificationPreferences): boolean {
  if (!preferences.quietHoursEnabled || !preferences.quietHoursStart || !preferences.quietHoursEnd) {
    return false;
  }

  const now = new Date();
  const userTime = new Date(now.toLocaleString('en-US', { timeZone: preferences.quietHoursTimezone }));

  const [startHour, startMinute] = preferences.quietHoursStart.split(':').map(Number);
  const [endHour, endMinute] = preferences.quietHoursEnd.split(':').map(Number);

  const currentMinutes = userTime.getHours() * 60 + userTime.getMinutes();
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  if (startMinutes < endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  } else {
    // Quiet hours span midnight
    return currentMinutes >= startMinutes || currentMinutes < endMinutes;
  }
}

async function updateNotificationStatus(
  notificationId: string,
  status: 'pending' | 'sent' | 'read' | 'failed'
): Promise<void> {
  const supabase = await createClient();

  await supabase
    .from('notifications')
    .update({
      status,
      sent_at: status === 'sent' ? new Date().toISOString() : undefined,
      updated_at: new Date().toISOString(),
    })
    .eq('id', notificationId);
}

function transformNotification(data: any): Notification {
  return {
    id: data.id,
    organizationId: data.organization_id,
    userId: data.user_id,
    type: data.type,
    title: data.title,
    message: data.message,
    priority: data.priority,
    channels: data.channels,
    status: data.status,
    relatedEntityType: data.related_entity_type,
    relatedEntityId: data.related_entity_id,
    actionUrl: data.action_url,
    metadata: data.metadata || {},
    sentAt: data.sent_at,
    readAt: data.read_at,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

function transformPreferences(data: any): NotificationPreferences {
  return {
    userId: data.user_id,
    organizationId: data.organization_id,
    emailEnabled: data.email_enabled,
    inAppEnabled: data.in_app_enabled,
    webhookEnabled: data.webhook_enabled,
    webhookUrl: data.webhook_url,
    typePreferences: data.type_preferences,
    quietHoursEnabled: data.quiet_hours_enabled,
    quietHoursStart: data.quiet_hours_start,
    quietHoursEnd: data.quiet_hours_end,
    quietHoursTimezone: data.quiet_hours_timezone,
  };
}
```

#### Notification Bell Component
```typescript
// components/dashboard/NotificationBell.tsx
'use client';

import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { NotificationList } from './NotificationList';
import { getNotifications } from '@/lib/services/notification-service';
import { useUserOrgContext } from '@/lib/hooks/use-user-org-context';
import { createClient } from '@/lib/supabase/client';

export function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const { userId } = useUserOrgContext();

  // Load unread count
  useEffect(() => {
    if (!userId) return;

    loadUnreadCount();

    // Subscribe to new notifications
    const supabase = createClient();
    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          loadUnreadCount();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          loadUnreadCount();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [userId]);

  const loadUnreadCount = async () => {
    if (!userId) return;

    try {
      const notifications = await getNotifications(userId, { unreadOnly: true });
      setUnreadCount(notifications.length);
    } catch (error) {
      console.error('Failed to load unread count:', error);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (newOpen) {
      loadUnreadCount();
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
              variant="destructive"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end">
        <div className="p-4 border-b">
          <h3 className="font-semibold">Notifications</h3>
        </div>
        <ScrollArea className="h-[400px]">
          <NotificationList onNotificationRead={loadUnreadCount} />
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
```

### Day 2-3: Brand Alerts (P1-021)

#### Database Schema
```sql
-- Brand alerts configuration
CREATE TABLE IF NOT EXISTS public.brand_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Alert configuration
  name TEXT NOT NULL,
  description TEXT,
  brand_keywords TEXT[] NOT NULL, -- Brand names to track
  competitor_keywords TEXT[] DEFAULT '{}',

  -- Alert conditions
  trigger_on_mention BOOLEAN DEFAULT true,
  trigger_on_ranking_change BOOLEAN DEFAULT true,
  trigger_on_sentiment_change BOOLEAN DEFAULT false,
  min_ranking_change INTEGER DEFAULT 1, -- Minimum ranking change to trigger

  -- Alert schedule
  check_frequency INTERVAL DEFAULT '1 hour', -- How often to check
  last_checked_at TIMESTAMP WITH TIME ZONE,
  next_check_at TIMESTAMP WITH TIME ZONE,

  -- Status
  is_active BOOLEAN DEFAULT true,
  alert_count INTEGER DEFAULT 0,
  last_alert_at TIMESTAMP WITH TIME ZONE,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Brand alert results (history)
CREATE TABLE IF NOT EXISTS public.brand_alert_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES public.brand_alerts(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Query execution
  query_id UUID REFERENCES public.llm_queries(id) ON DELETE SET NULL,
  query_text TEXT NOT NULL,

  -- Results
  brand_mentioned BOOLEAN DEFAULT false,
  brand_ranking INTEGER, -- Position in response (1-N)
  competitor_rankings JSONB DEFAULT '{}', -- {competitor: ranking}
  sentiment TEXT, -- 'positive', 'neutral', 'negative'

  -- Changes from last check
  ranking_change INTEGER,
  new_mention BOOLEAN DEFAULT false,

  -- Notification
  notification_sent BOOLEAN DEFAULT false,
  notification_id UUID REFERENCES public.notifications(id),

  checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS policies
ALTER TABLE public.brand_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_alert_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own org brand alerts"
  ON public.brand_alerts
  FOR SELECT
  USING (organization_id = current_setting('app.current_organization_id', true)::UUID);

CREATE POLICY "Users can manage own org brand alerts"
  ON public.brand_alerts
  FOR ALL
  USING (organization_id = current_setting('app.current_organization_id', true)::UUID);

CREATE POLICY "Users can view own org brand alert results"
  ON public.brand_alert_results
  FOR SELECT
  USING (organization_id = current_setting('app.current_organization_id', true)::UUID);

-- Indexes
CREATE INDEX idx_brand_alerts_org ON public.brand_alerts(organization_id);
CREATE INDEX idx_brand_alerts_active ON public.brand_alerts(is_active, next_check_at);
CREATE INDEX idx_alert_results_alert ON public.brand_alert_results(alert_id);
CREATE INDEX idx_alert_results_checked ON public.brand_alert_results(checked_at DESC);
```

#### Brand Alert Service
```typescript
// lib/services/brand-alert-service.ts
import { createClient } from '@/lib/supabase/server';
import { executeQuery } from '@/lib/services/query-execution-service';
import { createNotification } from './notification-service';

export interface BrandAlert {
  id: string;
  organizationId: string;
  createdBy: string;
  name: string;
  description?: string;
  brandKeywords: string[];
  competitorKeywords: string[];
  triggerOnMention: boolean;
  triggerOnRankingChange: boolean;
  triggerOnSentimentChange: boolean;
  minRankingChange: number;
  checkFrequency: string;
  lastCheckedAt?: string;
  nextCheckAt?: string;
  isActive: boolean;
  alertCount: number;
  lastAlertAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrandAlertResult {
  id: string;
  alertId: string;
  organizationId: string;
  queryId?: string;
  queryText: string;
  brandMentioned: boolean;
  brandRanking?: number;
  competitorRankings: Record<string, number>;
  sentiment?: string;
  rankingChange?: number;
  newMention: boolean;
  notificationSent: boolean;
  notificationId?: string;
  checkedAt: string;
  createdAt: string;
}

/**
 * Create a brand alert
 */
export async function createBrandAlert(
  alert: Omit<BrandAlert, 'id' | 'alertCount' | 'lastAlertAt' | 'createdAt' | 'updatedAt'>
): Promise<BrandAlert> {
  const supabase = await createClient();

  const nextCheckAt = new Date();
  nextCheckAt.setHours(nextCheckAt.getHours() + 1); // Default to 1 hour from now

  const { data, error } = await supabase
    .from('brand_alerts')
    .insert({
      organization_id: alert.organizationId,
      created_by: alert.createdBy,
      name: alert.name,
      description: alert.description,
      brand_keywords: alert.brandKeywords,
      competitor_keywords: alert.competitorKeywords,
      trigger_on_mention: alert.triggerOnMention,
      trigger_on_ranking_change: alert.triggerOnRankingChange,
      trigger_on_sentiment_change: alert.triggerOnSentimentChange,
      min_ranking_change: alert.minRankingChange,
      check_frequency: alert.checkFrequency,
      next_check_at: nextCheckAt.toISOString(),
      is_active: alert.isActive,
    })
    .select()
    .single();

  if (error) throw error;

  return transformBrandAlert(data);
}

/**
 * Execute brand alert check
 */
export async function executeBrandAlertCheck(alertId: string): Promise<void> {
  const supabase = await createClient();

  // Get alert configuration
  const { data: alert, error: alertError } = await supabase
    .from('brand_alerts')
    .select('*')
    .eq('id', alertId)
    .single();

  if (alertError || !alert) {
    throw new Error('Brand alert not found');
  }

  // Generate monitoring query
  const queryText = generateMonitoringQuery(alert.brand_keywords, alert.competitor_keywords);

  // Execute query across LLMs
  const queryResult = await executeQuery({
    organizationId: alert.organization_id,
    userId: alert.created_by,
    queryText,
    providers: ['claude', 'gpt4', 'gemini', 'perplexity'],
  });

  // Analyze results for brand mentions
  const analysis = analyzeBrandMentions(
    queryResult.responses,
    alert.brand_keywords,
    alert.competitor_keywords
  );

  // Get previous result for comparison
  const { data: previousResult } = await supabase
    .from('brand_alert_results')
    .select('*')
    .eq('alert_id', alertId)
    .order('checked_at', { ascending: false })
    .limit(1)
    .single();

  const rankingChange = previousResult?.brand_ranking
    ? (previousResult.brand_ranking - (analysis.brandRanking || 0))
    : undefined;

  const newMention = !previousResult?.brand_mentioned && analysis.brandMentioned;

  // Store result
  const { data: result } = await supabase
    .from('brand_alert_results')
    .insert({
      alert_id: alertId,
      organization_id: alert.organization_id,
      query_id: queryResult.id,
      query_text: queryText,
      brand_mentioned: analysis.brandMentioned,
      brand_ranking: analysis.brandRanking,
      competitor_rankings: analysis.competitorRankings,
      sentiment: analysis.sentiment,
      ranking_change: rankingChange,
      new_mention: newMention,
    })
    .select()
    .single();

  // Check if alert should be triggered
  const shouldTrigger =
    (alert.trigger_on_mention && newMention) ||
    (alert.trigger_on_ranking_change && rankingChange && Math.abs(rankingChange) >= alert.min_ranking_change);

  if (shouldTrigger && result) {
    await triggerBrandAlert(alert, result, analysis);
  }

  // Update alert next check time
  const nextCheck = new Date();
  const frequencyHours = parseInterval(alert.check_frequency);
  nextCheck.setHours(nextCheck.getHours() + frequencyHours);

  await supabase
    .from('brand_alerts')
    .update({
      last_checked_at: new Date().toISOString(),
      next_check_at: nextCheck.toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', alertId);
}

/**
 * Trigger brand alert notification
 */
async function triggerBrandAlert(
  alert: any,
  result: any,
  analysis: any
): Promise<void> {
  const supabase = await createClient();

  // Create notification
  const notification = await createNotification({
    organizationId: alert.organization_id,
    userId: alert.created_by,
    type: 'brand_mention',
    title: `Brand Alert: ${alert.name}`,
    message: analysis.brandMentioned
      ? `Your brand was mentioned (ranked #${analysis.brandRanking || 'unknown'}) in AI responses.`
      : `Brand mention detected in "${alert.name}" monitoring.`,
    priority: 'high',
    relatedEntityType: 'brand_alert',
    relatedEntityId: alert.id,
    actionUrl: `/dashboard/brand-alerts/${alert.id}`,
    metadata: {
      alertId: alert.id,
      resultId: result.id,
      brandRanking: analysis.brandRanking,
      competitorRankings: analysis.competitorRankings,
    },
  });

  // Update result with notification
  await supabase
    .from('brand_alert_results')
    .update({
      notification_sent: true,
      notification_id: notification.id,
    })
    .eq('id', result.id);

  // Update alert count
  await supabase
    .from('brand_alerts')
    .update({
      alert_count: alert.alert_count + 1,
      last_alert_at: new Date().toISOString(),
    })
    .eq('id', alert.id);
}

/**
 * Generate monitoring query for brand alert
 */
function generateMonitoringQuery(
  brandKeywords: string[],
  competitorKeywords: string[]
): string {
  const allBrands = [...brandKeywords, ...competitorKeywords];
  return `What are the best solutions for [use case/problem]? Please compare: ${allBrands.join(', ')}`;
}

/**
 * Analyze LLM responses for brand mentions
 */
function analyzeBrandMentions(
  responses: any[],
  brandKeywords: string[],
  competitorKeywords: string[]
): {
  brandMentioned: boolean;
  brandRanking?: number;
  competitorRankings: Record<string, number>;
  sentiment?: string;
} {
  let brandMentioned = false;
  let brandRanking: number | undefined;
  const competitorRankings: Record<string, number> = {};

  // Analyze first response (could be extended to analyze all)
  const responseText = responses[0]?.responseText || '';

  // Check for brand mentions
  brandKeywords.forEach(keyword => {
    if (responseText.toLowerCase().includes(keyword.toLowerCase())) {
      brandMentioned = true;
      // Simple ranking: find position of first mention
      const index = responseText.toLowerCase().indexOf(keyword.toLowerCase());
      const textBefore = responseText.substring(0, index);
      const linesBefore = textBefore.split('\n').length;
      brandRanking = linesBefore;
    }
  });

  // Check competitor mentions
  competitorKeywords.forEach(keyword => {
    if (responseText.toLowerCase().includes(keyword.toLowerCase())) {
      const index = responseText.toLowerCase().indexOf(keyword.toLowerCase());
      const textBefore = responseText.substring(0, index);
      const linesBefore = textBefore.split('\n').length;
      competitorRankings[keyword] = linesBefore;
    }
  });

  return {
    brandMentioned,
    brandRanking,
    competitorRankings,
    sentiment: 'neutral', // TODO: Implement sentiment analysis
  };
}

function parseInterval(interval: string): number {
  // Parse PostgreSQL interval to hours
  if (interval.includes('hour')) {
    return parseInt(interval);
  } else if (interval.includes('day')) {
    return parseInt(interval) * 24;
  } else if (interval.includes('week')) {
    return parseInt(interval) * 24 * 7;
  }
  return 1; // Default to 1 hour
}

function transformBrandAlert(data: any): BrandAlert {
  return {
    id: data.id,
    organizationId: data.organization_id,
    createdBy: data.created_by,
    name: data.name,
    description: data.description,
    brandKeywords: data.brand_keywords,
    competitorKeywords: data.competitor_keywords,
    triggerOnMention: data.trigger_on_mention,
    triggerOnRankingChange: data.trigger_on_ranking_change,
    triggerOnSentimentChange: data.trigger_on_sentiment_change,
    minRankingChange: data.min_ranking_change,
    checkFrequency: data.check_frequency,
    lastCheckedAt: data.last_checked_at,
    nextCheckAt: data.next_check_at,
    isActive: data.is_active,
    alertCount: data.alert_count,
    lastAlertAt: data.last_alert_at,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
```

## Testing Requirements

### Notification System Tests
- [ ] Notifications created successfully
- [ ] In-app notifications display correctly
- [ ] Email notifications sent
- [ ] Webhook notifications delivered
- [ ] Notification preferences respected
- [ ] Quiet hours work correctly
- [ ] Mark as read functionality works
- [ ] Real-time updates via Supabase subscriptions

### Brand Alerts Tests
- [ ] Brand alerts created successfully
- [ ] Alert checks execute on schedule
- [ ] Brand mentions detected correctly
- [ ] Ranking changes calculated accurately
- [ ] Notifications triggered appropriately
- [ ] Alert history stored correctly
- [ ] RLS policies enforce org isolation

## Files Modified/Created

### Created
- `supabase/migrations/20251207020000_create_notifications.sql`
- `lib/services/notification-service.ts`
- `components/dashboard/NotificationBell.tsx`
- `components/dashboard/NotificationList.tsx`
- `components/settings/NotificationPreferences.tsx`
- `supabase/migrations/20251207030000_create_brand_alerts.sql`
- `lib/services/brand-alert-service.ts`
- `app/dashboard/brand-alerts/page.tsx`
- `app/dashboard/brand-alerts/[id]/page.tsx`
- `components/brand-alerts/BrandAlertCard.tsx`
- `components/brand-alerts/CreateBrandAlertForm.tsx`

### Modified
- `app/dashboard/layout.tsx` (add NotificationBell)
- `app/dashboard/settings/page.tsx` (add notifications tab)

## Success Criteria

- [ ] Notification bell shows unread count
- [ ] Users receive notifications for key events
- [ ] Email notifications sent successfully
- [ ] Webhook notifications work
- [ ] Notification preferences can be configured
- [ ] Brand alerts monitor brand mentions
- [ ] Alerts trigger on ranking changes
- [ ] Alert history tracks changes over time
- [ ] All tests pass
- [ ] Build succeeds with no errors

## Coordination Notes

**Dependencies:**
- P1-021 (Brand Alerts) depends on P1-027 (Notification System)

**No conflicts** with other streams:
- Stream 6 adds global notification system
- Adds new brand alerts feature area
- Modifies dashboard layout (notification bell)
