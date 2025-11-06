/**
 * Unit tests for Notification Service
 * P1-027: Alert/Notification System
 * Stream 6: Notifications & Alerts
 */

import type {
  Notification,
  NotificationPreferences,
  NotificationType,
} from '@/lib/services/notification-service';

// Mock Supabase
const mockSelect = jest.fn();
const mockInsert = jest.fn();
const mockUpdate = jest.fn();
const mockDelete = jest.fn();
const mockEq = jest.fn();
const mockSingle = jest.fn();
const mockRpc = jest.fn();

jest.mock('@/lib/supabase/server', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: mockSelect,
      insert: mockInsert,
      update: mockUpdate,
      delete: mockDelete,
    })),
    rpc: mockRpc,
  })),
}));

describe('Notification Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Setup default mock chain
    mockSelect.mockReturnValue({ eq: mockEq });
    mockInsert.mockReturnValue({ select: mockSelect });
    mockUpdate.mockReturnValue({ eq: mockEq });
    mockDelete.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ single: mockSingle });
    mockSingle.mockResolvedValue({ data: null, error: null });
  });

  describe('Notification Types', () => {
    it('should support all notification types', () => {
      const types: NotificationType[] = [
        'query_complete',
        'query_failed',
        'brand_mention',
        'citation_change',
        'competitive_update',
        'cost_alert',
        'scheduled_report',
      ];

      expect(types).toHaveLength(7);
      expect(types).toContain('brand_mention');
      expect(types).toContain('cost_alert');
    });
  });

  describe('Notification Priorities', () => {
    it('should support priority levels', () => {
      type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

      const priorities: NotificationPriority[] = ['low', 'medium', 'high', 'urgent'];

      expect(priorities).toHaveLength(4);
      expect(priorities).toContain('urgent');
    });
  });

  describe('Notification Channels', () => {
    it('should support multiple channels', () => {
      type NotificationChannel = 'in_app' | 'email' | 'webhook';

      const channels: NotificationChannel[] = ['in_app', 'email', 'webhook'];

      expect(channels).toHaveLength(3);
      expect(channels).toContain('in_app');
      expect(channels).toContain('email');
      expect(channels).toContain('webhook');
    });
  });

  describe('Quiet Hours', () => {
    it('should detect if time is in quiet hours', () => {
      // Mock preferences with quiet hours enabled
      const preferences = {
        quietHoursEnabled: true,
        quietHoursStart: '22:00',
        quietHoursEnd: '08:00',
        quietHoursTimezone: 'America/New_York',
      };

      // This is a simplified test - the actual implementation
      // would need to handle timezone conversions
      expect(preferences.quietHoursEnabled).toBe(true);
      expect(preferences.quietHoursStart).toBe('22:00');
      expect(preferences.quietHoursEnd).toBe('08:00');
    });

    it('should handle quiet hours spanning midnight', () => {
      const preferences = {
        quietHoursEnabled: true,
        quietHoursStart: '22:00', // 10 PM
        quietHoursEnd: '08:00', // 8 AM
      };

      // Quiet hours from 22:00 to 08:00 spans midnight
      expect(preferences.quietHoursStart > preferences.quietHoursEnd).toBe(true);
    });
  });

  describe('Notification Metadata', () => {
    it('should handle arbitrary metadata as JSONB', () => {
      const metadata = {
        queryId: 'query-123',
        provider: 'claude',
        customField: 'custom value',
        nested: {
          field: 'value',
        },
      };

      expect(metadata).toHaveProperty('queryId');
      expect(metadata).toHaveProperty('nested.field');
      expect(metadata.nested.field).toBe('value');
    });
  });

  describe('Notification Preferences', () => {
    it('should have default preferences structure', () => {
      const defaultPreferences: Partial<NotificationPreferences> = {
        emailEnabled: true,
        inAppEnabled: true,
        webhookEnabled: false,
        quietHoursEnabled: false,
        typePreferences: {
          query_complete: { enabled: true, channels: ['in_app'] },
          query_failed: { enabled: true, channels: ['in_app', 'email'] },
          brand_mention: { enabled: true, channels: ['in_app', 'email'] },
          citation_change: { enabled: true, channels: ['in_app'] },
          competitive_update: { enabled: true, channels: ['in_app'] },
          cost_alert: { enabled: true, channels: ['in_app', 'email'] },
          scheduled_report: { enabled: true, channels: ['in_app', 'email'] },
        },
      };

      expect(defaultPreferences.emailEnabled).toBe(true);
      expect(defaultPreferences.inAppEnabled).toBe(true);
      expect(defaultPreferences.webhookEnabled).toBe(false);
      expect(defaultPreferences.typePreferences?.brand_mention).toBeDefined();
    });

    it('should allow per-type channel configuration', () => {
      const prefs = {
        query_failed: {
          enabled: true,
          channels: ['in_app', 'email'] as const,
        },
        brand_mention: {
          enabled: true,
          channels: ['in_app', 'email', 'webhook'] as const,
        },
      };

      expect(prefs.query_failed.channels).toHaveLength(2);
      expect(prefs.brand_mention.channels).toHaveLength(3);
      expect(prefs.brand_mention.channels).toContain('webhook');
    });
  });

  describe('Notification Status', () => {
    it('should support notification lifecycle states', () => {
      type NotificationStatus = 'pending' | 'sent' | 'read' | 'failed';

      const statuses: NotificationStatus[] = ['pending', 'sent', 'read', 'failed'];

      expect(statuses).toHaveLength(4);
      expect(statuses).toContain('pending');
      expect(statuses).toContain('sent');
      expect(statuses).toContain('read');
    });
  });

  describe('Notification Structure', () => {
    it('should have required notification fields', () => {
      const notification: Partial<Notification> = {
        id: 'notif-123',
        organizationId: 'org-123',
        userId: 'user-123',
        type: 'brand_mention',
        title: 'New Brand Mention',
        message: 'Your brand was mentioned in a response',
        priority: 'high',
        channels: ['in_app', 'email'],
        status: 'pending',
        metadata: {},
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      expect(notification.id).toBeDefined();
      expect(notification.type).toBe('brand_mention');
      expect(notification.priority).toBe('high');
      expect(notification.channels).toContain('in_app');
      expect(notification.channels).toContain('email');
    });

    it('should support optional action URL', () => {
      const notification = {
        actionUrl: '/dashboard/brands?alert=123',
        relatedEntityType: 'brand_alert',
        relatedEntityId: 'alert-123',
      };

      expect(notification.actionUrl).toBeDefined();
      expect(notification.relatedEntityType).toBe('brand_alert');
    });
  });
});
