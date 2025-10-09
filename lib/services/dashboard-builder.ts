/**
 * Custom Dashboard Builder Service
 *
 * Create and manage custom dashboards with configurable widgets.
 */

import { createClient } from '@/lib/supabase/server';

// ============================================================================
// Types
// ============================================================================

export type WidgetType = 'metric_card' | 'chart' | 'table' | 'text';
export type ChartType = 'bar' | 'line' | 'pie' | 'area';

export interface DashboardWidget {
  id: string;
  type: WidgetType;
  title: string;
  position: { x: number; y: number; w: number; h: number };
  config: {
    metric?: string;
    chartType?: ChartType;
    dataSource?: string;
    filters?: Record<string, any>;
    displayOptions?: Record<string, any>;
  };
}

export interface CustomDashboard {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  widgets: DashboardWidget[];
  layout_config?: Record<string, any>;
  is_public: boolean;
  public_token?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardTemplate {
  name: string;
  description: string;
  widgets: Omit<DashboardWidget, 'id'>[];
}

// ============================================================================
// Dashboard Builder Class
// ============================================================================

export class DashboardBuilder {
  /**
   * Create a new custom dashboard
   */
  async createDashboard(params: {
    org_id: string;
    name: string;
    description?: string;
    created_by: string;
    template?: string;
  }): Promise<{ success: boolean; dashboard?: CustomDashboard; error?: string }> {
    try {
      const supabase = await createClient();

      // Get template widgets if specified
      let widgets: DashboardWidget[] = [];
      if (params.template) {
        const template = this.getTemplate(params.template);
        if (template) {
          widgets = template.widgets.map((w, i) => ({
            ...w,
            id: `widget-${i}`,
          }));
        }
      }

      const { data, error } = await supabase
        .from('custom_dashboards')
        .insert({
          org_id: params.org_id,
          name: params.name,
          description: params.description,
          widgets: JSON.stringify(widgets),
          is_public: false,
          created_by: params.created_by,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating dashboard:', error);
        return { success: false, error: error.message };
      }

      return { success: true, dashboard: this.parseDashboard(data) };
    } catch (err) {
      console.error('Error creating dashboard:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Update dashboard
   */
  async updateDashboard(
    dashboardId: string,
    updates: Partial<Pick<CustomDashboard, 'name' | 'description' | 'widgets' | 'is_public'>>
  ): Promise<{ success: boolean; dashboard?: CustomDashboard; error?: string }> {
    try {
      const supabase = await createClient();

      const updateData: any = { ...updates };
      if (updates.widgets) {
        updateData.widgets = JSON.stringify(updates.widgets);
      }

      const { data, error } = await supabase
        .from('custom_dashboards')
        .update(updateData)
        .eq('id', dashboardId)
        .select()
        .single();

      if (error) {
        console.error('Error updating dashboard:', error);
        return { success: false, error: error.message };
      }

      return { success: true, dashboard: this.parseDashboard(data) };
    } catch (err) {
      console.error('Error updating dashboard:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Get dashboard by ID
   */
  async getDashboard(
    dashboardId: string
  ): Promise<{ success: boolean; dashboard?: CustomDashboard; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('custom_dashboards')
        .select('*')
        .eq('id', dashboardId)
        .single();

      if (error || !data) {
        return { success: false, error: error?.message || 'Dashboard not found' };
      }

      return { success: true, dashboard: this.parseDashboard(data) };
    } catch (err) {
      console.error('Error getting dashboard:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * List dashboards for organization
   */
  async listDashboards(
    orgId: string
  ): Promise<{ success: boolean; dashboards?: CustomDashboard[]; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('custom_dashboards')
        .select('*')
        .eq('org_id', orgId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error listing dashboards:', error);
        return { success: false, error: error.message };
      }

      const dashboards = (data || []).map((d) => this.parseDashboard(d));
      return { success: true, dashboards };
    } catch (err) {
      console.error('Error listing dashboards:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Delete dashboard
   */
  async deleteDashboard(
    dashboardId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const supabase = await createClient();

      const { error } = await supabase
        .from('custom_dashboards')
        .delete()
        .eq('id', dashboardId);

      if (error) {
        console.error('Error deleting dashboard:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      console.error('Error deleting dashboard:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Generate public share token
   */
  async generatePublicToken(
    dashboardId: string
  ): Promise<{ success: boolean; token?: string; error?: string }> {
    try {
      const token = this.generateRandomToken();
      const supabase = await createClient();

      const { error } = await supabase
        .from('custom_dashboards')
        .update({
          is_public: true,
          public_token: token,
        })
        .eq('id', dashboardId);

      if (error) {
        console.error('Error generating public token:', error);
        return { success: false, error: error.message };
      }

      return { success: true, token };
    } catch (err) {
      console.error('Error generating public token:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Get dashboard by public token
   */
  async getDashboardByToken(
    token: string
  ): Promise<{ success: boolean; dashboard?: CustomDashboard; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('custom_dashboards')
        .select('*')
        .eq('public_token', token)
        .eq('is_public', true)
        .single();

      if (error || !data) {
        return { success: false, error: 'Dashboard not found or not public' };
      }

      return { success: true, dashboard: this.parseDashboard(data) };
    } catch (err) {
      console.error('Error getting dashboard by token:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  // ============================================================================
  // Templates
  // ============================================================================

  /**
   * Get dashboard template by name
   */
  private getTemplate(name: string): DashboardTemplate | null {
    const templates: Record<string, DashboardTemplate> = {
      executive: {
        name: 'Executive Overview',
        description: 'High-level metrics for executives',
        widgets: [
          {
            type: 'metric_card',
            title: 'Total Queries',
            position: { x: 0, y: 0, w: 3, h: 2 },
            config: {
              metric: 'total_queries',
              dataSource: 'analytics',
            },
          },
          {
            type: 'metric_card',
            title: 'Total Citations',
            position: { x: 3, y: 0, w: 3, h: 2 },
            config: {
              metric: 'total_citations',
              dataSource: 'analytics',
            },
          },
          {
            type: 'metric_card',
            title: 'Avg Citations/Query',
            position: { x: 6, y: 0, w: 3, h: 2 },
            config: {
              metric: 'avg_citations_per_query',
              dataSource: 'analytics',
            },
          },
          {
            type: 'chart',
            title: 'Citation Trend',
            position: { x: 0, y: 2, w: 9, h: 4 },
            config: {
              chartType: 'line',
              dataSource: 'citation_trend',
            },
          },
        ],
      },
      content: {
        name: 'Content Performance',
        description: 'Track content citation performance',
        widgets: [
          {
            type: 'table',
            title: 'Top Performing Content',
            position: { x: 0, y: 0, w: 6, h: 4 },
            config: {
              dataSource: 'top_content',
            },
          },
          {
            type: 'chart',
            title: 'Content by Type',
            position: { x: 6, y: 0, w: 3, h: 4 },
            config: {
              chartType: 'pie',
              dataSource: 'content_types',
            },
          },
        ],
      },
      competitive: {
        name: 'Competitive Analysis',
        description: 'Monitor competitor performance',
        widgets: [
          {
            type: 'chart',
            title: 'Market Share',
            position: { x: 0, y: 0, w: 6, h: 4 },
            config: {
              chartType: 'bar',
              dataSource: 'market_share',
            },
          },
          {
            type: 'table',
            title: 'Content Gaps',
            position: { x: 6, y: 0, w: 3, h: 4 },
            config: {
              dataSource: 'content_gaps',
            },
          },
        ],
      },
    };

    return templates[name] || null;
  }

  /**
   * List available templates
   */
  getAvailableTemplates(): Array<{ id: string; name: string; description: string }> {
    return [
      { id: 'executive', name: 'Executive Overview', description: 'High-level metrics for executives' },
      { id: 'content', name: 'Content Performance', description: 'Track content citation performance' },
      { id: 'competitive', name: 'Competitive Analysis', description: 'Monitor competitor performance' },
    ];
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private parseDashboard(data: any): CustomDashboard {
    return {
      ...data,
      widgets: typeof data.widgets === 'string' ? JSON.parse(data.widgets) : data.widgets,
    };
  }

  private generateRandomToken(): string {
    return Array.from({ length: 32 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join('');
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const dashboardBuilder = new DashboardBuilder();
