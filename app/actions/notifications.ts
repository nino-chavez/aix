'use server';

/**
 * Server Actions for Notification Operations
 * Wraps notification service functions for client component use
 * P1-027: Alert/Notification System
 * Stream 6: Notifications & Alerts
 */

import { revalidatePath } from 'next/cache';
import {
  createNotification,
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  type Notification,
  type NotificationType,
} from '@/lib/services/notification-service';

export async function createNotificationAction(params: {
  organizationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  relatedEntityType?: string;
  relatedEntityId?: string;
  actionUrl?: string;
  metadata?: Record<string, any>;
}): Promise<Notification> {
  const notification = await createNotification(params);
  revalidatePath('/dashboard');
  return notification;
}

export async function getNotificationsAction(
  userId: string,
  options?: {
    limit?: number;
    unreadOnly?: boolean;
    type?: NotificationType;
    offset?: number;
  }
): Promise<Notification[]> {
  return await getNotifications(userId, options);
}

export async function getUnreadCountAction(userId: string): Promise<number> {
  return await getUnreadCount(userId);
}

export async function markNotificationReadAction(notificationId: string): Promise<void> {
  await markNotificationRead(notificationId);
  revalidatePath('/dashboard');
}

export async function markAllNotificationsReadAction(userId: string): Promise<void> {
  await markAllNotificationsRead(userId);
  revalidatePath('/dashboard');
}

export async function deleteNotificationAction(notificationId: string): Promise<void> {
  await deleteNotification(notificationId);
  revalidatePath('/dashboard');
}
