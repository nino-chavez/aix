/**
 * Notification Service
 * Handles creation and delivery of notifications via multiple channels
 * P1-027: Alert/Notification System
 * Stream 6: Notifications & Alerts
 */

import { createClient } from '@/lib/supabase/server';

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
export type NotificationStatus = 'pending' | 'sent' | 'read' | 'failed';

export interface Notification {
  id: string;
  organizationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  channels: NotificationChannel[];
  status: NotificationStatus;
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
  id: string;
  userId: string;
  organizationId: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  webhookEnabled: boolean;
  webhookUrl?: string;
  typePreferences: Record<
    NotificationType,
    {
      enabled: boolean;
      channels: NotificationChannel[];
    }
  >;
  quietHoursEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  quietHoursTimezone: string;
  createdAt: string;
  updatedAt: string;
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
    // Return empty notification (silently skip)
    return {} as Notification;
  }

  // Determine channels based on preferences
  const channels = typePrefs.channels.filter((channel) => {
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
    console.log(`User ${params.userId} is in quiet hours, notification will be queued`);
    // For now, just log - in production, queue for later delivery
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

  // Send via enabled channels (async, don't wait)
  sendNotificationViaChannels(notification, channels, preferences).catch((err) =>
    console.error('Failed to send notification via channels:', err)
  );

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
  _preferences: NotificationPreferences // Reserved for future email customization
): Promise<void> {
  try {
    // Get user email
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.email) {
      console.error('User email not found');
      return;
    }

    // TODO: Integrate with email service (Resend, SendGrid, etc.)
    // For now, just log
    console.log('Email notification would be sent to:', user.email);
    console.log('Title:', notification.title);
    console.log('Message:', notification.message);

    // Example integration with Resend:
    // await sendEmail({
    //   to: user.email,
    //   subject: notification.title,
    //   html: `
    //     <h2>${notification.title}</h2>
    //     <p>${notification.message}</p>
    //     ${notification.action_url ? `<p><a href="${notification.action_url}">View Details</a></p>` : ''}
    //   `,
    // });
  } catch (error) {
    console.error('Failed to send email notification:', error);
  }
}

/**
 * Send webhook notification
 */
async function sendWebhookNotification(notification: any, webhookUrl: string): Promise<void> {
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
  updates: Partial<Omit<NotificationPreferences, 'id' | 'userId' | 'organizationId' | 'createdAt' | 'updatedAt'>>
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
    offset?: number;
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

  if (options?.offset) {
    query = query.range(options.offset, (options.offset + (options.limit || 20)) - 1);
  } else if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;

  if (error) throw error;

  return data.map(transformNotification);
}

/**
 * Get unread notification count
 */
export async function getUnreadCount(userId: string): Promise<number> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('get_unread_notification_count', {
    p_user_id: userId,
  });

  if (error) throw error;

  return data || 0;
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
 * Delete notification
 */
export async function deleteNotification(notificationId: string): Promise<void> {
  const supabase = await createClient();

  await supabase.from('notifications').delete().eq('id', notificationId);
}

/**
 * Check if current time is in quiet hours
 */
function isInQuietHours(preferences: NotificationPreferences): boolean {
  if (
    !preferences.quietHoursEnabled ||
    !preferences.quietHoursStart ||
    !preferences.quietHoursEnd
  ) {
    return false;
  }

  const now = new Date();
  const userTime = new Date(
    now.toLocaleString('en-US', { timeZone: preferences.quietHoursTimezone })
  );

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
  status: NotificationStatus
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
    id: data.id,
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
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
