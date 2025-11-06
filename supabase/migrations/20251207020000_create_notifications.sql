-- Create notifications system
-- P1-027: Alert/Notification System
-- Stream 6: Notifications & Alerts

-- Create enum types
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
  }'::JSONB,

  -- Quiet hours
  quiet_hours_enabled BOOLEAN DEFAULT false,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  quiet_hours_timezone TEXT DEFAULT 'UTC',

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, organization_id)
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notifications
CREATE POLICY "Users can view own notifications"
  ON public.notifications
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON public.notifications
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications"
  ON public.notifications
  FOR INSERT
  WITH CHECK (true); -- Allow system to create notifications

-- RLS Policies for notification_preferences
CREATE POLICY "Users can view own notification preferences"
  ON public.notification_preferences
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own notification preferences"
  ON public.notification_preferences
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own notification preferences"
  ON public.notification_preferences
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own notification preferences"
  ON public.notification_preferences
  FOR DELETE
  USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_notifications_user ON public.notifications(user_id);
CREATE INDEX idx_notifications_org ON public.notifications(organization_id);
CREATE INDEX idx_notifications_status ON public.notifications(status);
CREATE INDEX idx_notifications_created ON public.notifications(created_at DESC);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, read_at) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_type ON public.notifications(type);
CREATE INDEX idx_notification_prefs_user ON public.notification_preferences(user_id);
CREATE INDEX idx_notification_prefs_org ON public.notification_preferences(organization_id);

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

-- Function to get unread notification count
CREATE OR REPLACE FUNCTION get_unread_notification_count(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
  count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER
  INTO count
  FROM public.notifications
  WHERE user_id = p_user_id AND read_at IS NULL AND auth.uid() = p_user_id;

  RETURN COALESCE(count, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up old read notifications (older than 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_notifications()
RETURNS void AS $$
BEGIN
  DELETE FROM public.notifications
  WHERE read_at IS NOT NULL
    AND read_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comment on tables
COMMENT ON TABLE public.notifications IS 'User notifications for various system events';
COMMENT ON TABLE public.notification_preferences IS 'User notification preferences and settings';

-- Comment on columns
COMMENT ON COLUMN public.notifications.type IS 'Notification type: query_complete, query_failed, brand_mention, citation_change, competitive_update, cost_alert, scheduled_report';
COMMENT ON COLUMN public.notifications.channels IS 'Delivery channels for this notification';
COMMENT ON COLUMN public.notifications.action_url IS 'Deep link URL to related entity';
COMMENT ON COLUMN public.notification_preferences.type_preferences IS 'JSONB object mapping notification types to their enabled status and channels';
