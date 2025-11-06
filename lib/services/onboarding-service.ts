/**
 * Onboarding service for tracking user onboarding progress
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { ONBOARDING_STEPS } from '@/lib/config/onboarding-steps';

export interface OnboardingProgress {
  id: string;
  userId: string;
  organizationId: string;
  completedSteps: string[];
  currentStep: string | null;
  isCompleted: boolean;
  dismissed: boolean;
  startedAt: string;
  completedAt: string | null;
  lastInteractionAt: string;
}

/**
 * Get user's onboarding progress
 */
export async function getOnboardingProgress(): Promise<OnboardingProgress | null> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('user_onboarding_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('organization_id', orgId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // No record found
      throw error;
    }

    return {
      id: data.id,
      userId: data.user_id,
      organizationId: data.organization_id,
      completedSteps: data.completed_steps || [],
      currentStep: data.current_step,
      isCompleted: data.is_completed,
      dismissed: data.dismissed,
      startedAt: data.started_at,
      completedAt: data.completed_at,
      lastInteractionAt: data.last_interaction_at,
    };
  } catch (error) {
    console.error('Error getting onboarding progress:', error);
    return null;
  }
}

/**
 * Initialize onboarding for a user
 */
export async function initializeOnboarding(): Promise<OnboardingProgress> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('user_onboarding_progress')
      .insert({
        user_id: userId,
        organization_id: orgId,
        current_step: ONBOARDING_STEPS[0].id,
        completed_steps: [],
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      userId: data.user_id,
      organizationId: data.organization_id,
      completedSteps: data.completed_steps || [],
      currentStep: data.current_step,
      isCompleted: data.is_completed,
      dismissed: data.dismissed,
      startedAt: data.started_at,
      completedAt: data.completed_at,
      lastInteractionAt: data.last_interaction_at,
    };
  } catch (error) {
    console.error('Error initializing onboarding:', error);
    throw error;
  }
}

/**
 * Complete an onboarding step
 */
export async function completeOnboardingStep(stepId: string): Promise<void> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const progress = await getOnboardingProgress();
    if (!progress) {
      await initializeOnboarding();
      // Retry after initialization
      return completeOnboardingStep(stepId);
    }

    const completedSteps = [...progress.completedSteps, stepId];
    const currentStepIndex = ONBOARDING_STEPS.findIndex((s) => s.id === stepId);
    const nextStep = ONBOARDING_STEPS[currentStepIndex + 1];
    const isCompleted = !nextStep;

    await supabase
      .from('user_onboarding_progress')
      .update({
        completed_steps: completedSteps,
        current_step: nextStep?.id || null,
        is_completed: isCompleted,
        completed_at: isCompleted ? new Date().toISOString() : null,
        last_interaction_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('organization_id', orgId);
  } catch (error) {
    console.error('Error completing onboarding step:', error);
    throw error;
  }
}

/**
 * Dismiss onboarding
 */
export async function dismissOnboarding(): Promise<void> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    await supabase
      .from('user_onboarding_progress')
      .update({
        dismissed: true,
        last_interaction_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('organization_id', orgId);
  } catch (error) {
    console.error('Error dismissing onboarding:', error);
    throw error;
  }
}

/**
 * Restart onboarding
 */
export async function restartOnboarding(): Promise<void> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    await supabase
      .from('user_onboarding_progress')
      .update({
        completed_steps: [],
        current_step: ONBOARDING_STEPS[0].id,
        is_completed: false,
        dismissed: false,
        started_at: new Date().toISOString(),
        completed_at: null,
        last_interaction_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('organization_id', orgId);
  } catch (error) {
    console.error('Error restarting onboarding:', error);
    throw error;
  }
}

