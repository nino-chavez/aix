'use client';

/**
 * Notification List Component
 * Displays list of user notifications
 * P1-027: Alert/Notification System
 * Stream 6: Notifications & Alerts
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  Info,
  TrendingUp,
  FileText,
  MoreVertical,
  Check,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
  getNotificationsAction,
  markNotificationReadAction,
  markAllNotificationsReadAction,
  deleteNotificationAction,
} from '@/app/actions/notifications';
import type { Notification, NotificationType } from '@/lib/services/notification-service';
import { useToast } from '@/lib/hooks/use-toast';

const NOTIFICATION_ICONS: Record<NotificationType, any> = {
  query_complete: CheckCircle2,
  query_failed: AlertCircle,
  brand_mention: TrendingUp,
  citation_change: FileText,
  competitive_update: TrendingUp,
  cost_alert: AlertCircle,
  scheduled_report: FileText,
};

const NOTIFICATION_COLORS: Record<NotificationType, string> = {
  query_complete: 'text-green-500',
  query_failed: 'text-red-500',
  brand_mention: 'text-blue-500',
  citation_change: 'text-yellow-500',
  competitive_update: 'text-purple-500',
  cost_alert: 'text-orange-500',
  scheduled_report: 'text-indigo-500',
};

interface NotificationListProps {
  userId: string;
  onNotificationRead?: () => void;
}

export function NotificationList({ userId, onNotificationRead }: NotificationListProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    loadNotifications();
  }, [userId]);

  const loadNotifications = async () => {
    try {
      const data = await getNotificationsAction(userId, { limit: 50 });
      setNotifications(data);
    } catch (error) {
      console.error('Failed to load notifications:', error);
      toast({
        title: 'Error',
        description: 'Failed to load notifications',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read
    if (!notification.readAt) {
      try {
        await markNotificationReadAction(notification.id);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notification.id ? { ...n, readAt: new Date().toISOString() } : n
          )
        );
        onNotificationRead?.();
      } catch (error) {
        console.error('Failed to mark notification as read:', error);
      }
    }

    // Navigate to action URL if present
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsReadAction(userId);
      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          readAt: n.readAt || new Date().toISOString(),
        }))
      );
      onNotificationRead?.();
      toast({
        title: 'All notifications marked as read',
      });
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      toast({
        title: 'Error',
        description: 'Failed to mark notifications as read',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteNotification = async (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      await deleteNotificationAction(notificationId);
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
      onNotificationRead?.();
      toast({
        title: 'Notification deleted',
      });
    } catch (error) {
      console.error('Failed to delete notification:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete notification',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="p-8 text-center">
        <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
        <p className="text-sm text-muted-foreground">No notifications</p>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="divide-y">
      {unreadCount > 0 && (
        <div className="p-2 bg-muted/30">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMarkAllRead}
            className="w-full text-xs"
          >
            <Check className="h-3 w-3 mr-2" />
            Mark all as read
          </Button>
        </div>
      )}

      {notifications.map((notification) => {
        const Icon = NOTIFICATION_ICONS[notification.type] || Info;
        const iconColor = NOTIFICATION_COLORS[notification.type] || 'text-gray-500';
        const isUnread = !notification.readAt;

        return (
          <div
            key={notification.id}
            onClick={() => handleNotificationClick(notification)}
            className={`p-4 hover:bg-muted/50 cursor-pointer transition-colors ${
              isUnread ? 'bg-blue-500/5' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 ${iconColor}`}>
                <Icon className="h-5 w-5" />
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${isUnread ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {notification.title}
                    </p>
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                      {notification.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {isUnread && (
                      <div className="h-2 w-2 rounded-full bg-blue-500" title="Unread" />
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {!isUnread ? (
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNotificationClick(notification);
                            }}
                          >
                            <Check className="h-4 w-4 mr-2" />
                            Mark as unread
                          </DropdownMenuItem>
                        ) : null}
                        {notification.actionUrl && (
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(notification.actionUrl!);
                            }}
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={(e) => handleDeleteNotification(notification.id, e)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                  </p>

                  {notification.priority === 'urgent' && (
                    <Badge variant="destructive" className="text-xs">
                      Urgent
                    </Badge>
                  )}
                  {notification.priority === 'high' && (
                    <Badge variant="default" className="text-xs">
                      High Priority
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
