/**
 * Server actions for organization management
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { revalidatePath } from 'next/cache';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  your_domain: string | null;
  created_at: string;
}

/**
 * Get current user's organization
 */
export async function getCurrentOrganization(): Promise<{
  success: boolean;
  data?: Organization;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', orgId)
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Update organization details
 */
export async function updateOrganization(formData: {
  name: string;
  your_domain?: string;
}): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Validate name
    if (!formData.name || formData.name.trim().length < 2) {
      return {
        success: false,
        error: 'Organization name must be at least 2 characters',
      };
    }

    // Update organization
    const { error } = await supabase
      .from('organizations')
      .update({
        name: formData.name.trim(),
        your_domain: formData.your_domain?.trim() || null,
      })
      .eq('id', orgId);

    if (error) {
      return { success: false, error: error.message };
    }

    // Revalidate settings page
    revalidatePath('/dashboard/settings/organization');

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
