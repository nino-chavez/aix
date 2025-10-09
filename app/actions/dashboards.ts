'use server';

/**
 * Server Actions for Custom Dashboards
 */

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  dashboardBuilder,
  type CustomDashboard,
  type DashboardWidget,
} from '@/lib/services/dashboard-builder';

// Re-export types
export type { CustomDashboard, DashboardWidget };

// ============================================================================
// Dashboard Management
// ============================================================================

export async function createDashboard(params: {
  orgId: string;
  name: string;
  description?: string;
  createdBy: string;
  template?: string;
}): Promise<{ success: boolean; dashboard?: CustomDashboard; error?: string }> {
  await getUserOrgContext();
  return await dashboardBuilder.createDashboard({
    org_id: params.orgId,
    name: params.name,
    description: params.description,
    created_by: params.createdBy,
    template: params.template,
  });
}

export async function updateDashboard(
  dashboardId: string,
  updates: Partial<Pick<CustomDashboard, 'name' | 'description' | 'widgets' | 'is_public'>>
): Promise<{ success: boolean; dashboard?: CustomDashboard; error?: string }> {
  await getUserOrgContext();
  return await dashboardBuilder.updateDashboard(dashboardId, updates);
}

export async function getDashboard(
  dashboardId: string
): Promise<{ success: boolean; dashboard?: CustomDashboard; error?: string }> {
  await getUserOrgContext();
  return await dashboardBuilder.getDashboard(dashboardId);
}

export async function listDashboards(
  orgId: string
): Promise<{ success: boolean; dashboards?: CustomDashboard[]; error?: string }> {
  await getUserOrgContext();
  return await dashboardBuilder.listDashboards(orgId);
}

export async function deleteDashboard(
  dashboardId: string
): Promise<{ success: boolean; error?: string }> {
  await getUserOrgContext();
  return await dashboardBuilder.deleteDashboard(dashboardId);
}

export async function generatePublicToken(
  dashboardId: string
): Promise<{ success: boolean; token?: string; error?: string }> {
  await getUserOrgContext();
  return await dashboardBuilder.generatePublicToken(dashboardId);
}

export async function getDashboardByToken(
  token: string
): Promise<{ success: boolean; dashboard?: CustomDashboard; error?: string }> {
  await getUserOrgContext();
  return await dashboardBuilder.getDashboardByToken(token);
}

export async function getAvailableTemplates(): Promise<
  Array<{ id: string; name: string; description: string }>
> {
  await getUserOrgContext();
  return dashboardBuilder.getAvailableTemplates();
}
