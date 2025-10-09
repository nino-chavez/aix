/**
 * Server Actions for Prompt A/B Testing
 */

'use server';

import {
  getPromptTestService,
  type PromptTestInput,
  type PromptTestVariantInput,
  type PromptTestResultInput,
} from '@/lib/services/prompt-test-service';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';

/**
 * Create a new A/B test
 */
export async function createPromptTest(input: PromptTestInput) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const test = await service.createTest(input, orgId, user.id);

    return { success: true, data: test };
  } catch (error) {
    console.error('Error creating prompt test:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create test',
    };
  }
}

/**
 * Get a test by ID
 */
export async function getPromptTest(testId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const test = await service.getTest(testId, orgId);

    if (!test) {
      return { success: false, error: 'Test not found' };
    }

    return { success: true, data: test };
  } catch (error) {
    console.error('Error fetching prompt test:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch test',
    };
  }
}

/**
 * List prompt tests
 */
export async function listPromptTests(options?: {
  status?: string;
  limit?: number;
  offset?: number;
}) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const tests = await service.listTests(orgId, options);

    return { success: true, data: tests };
  } catch (error) {
    console.error('Error listing prompt tests:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list tests',
    };
  }
}

/**
 * Update a test
 */
export async function updatePromptTest(
  testId: string,
  updates: Partial<PromptTestInput>
) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const test = await service.updateTest(testId, updates, orgId, user.id);

    return { success: true, data: test };
  } catch (error) {
    console.error('Error updating prompt test:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update test',
    };
  }
}

/**
 * Delete a test
 */
export async function deletePromptTest(testId: string) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    await service.deleteTest(testId, orgId, user.id);

    return { success: true };
  } catch (error) {
    console.error('Error deleting prompt test:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete test',
    };
  }
}

/**
 * Add a variant to a test
 */
export async function addTestVariant(
  testId: string,
  input: PromptTestVariantInput
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const variant = await service.addVariant(testId, input, orgId);

    return { success: true, data: variant };
  } catch (error) {
    console.error('Error adding test variant:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add variant',
    };
  }
}

/**
 * Get all variants for a test
 */
export async function getTestVariants(testId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const variants = await service.getVariants(testId, orgId);

    return { success: true, data: variants };
  } catch (error) {
    console.error('Error fetching test variants:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch variants',
    };
  }
}

/**
 * Start a test run
 */
export async function startPromptTest(testId: string) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    await service.startTest(testId, orgId, user.id);

    return { success: true };
  } catch (error) {
    console.error('Error starting test:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to start test',
    };
  }
}

/**
 * Pause a test run
 */
export async function pausePromptTest(testId: string) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    await service.pauseTest(testId, orgId, user.id);

    return { success: true };
  } catch (error) {
    console.error('Error pausing test:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to pause test',
    };
  }
}

/**
 * Complete a test run
 */
export async function completePromptTest(testId: string) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    await service.completeTest(testId, orgId, user.id);

    return { success: true };
  } catch (error) {
    console.error('Error completing test:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to complete test',
    };
  }
}

/**
 * Record a test result
 */
export async function recordTestResult(
  testId: string,
  input: PromptTestResultInput
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const resultId = await service.recordResult(testId, input, orgId);

    return { success: true, data: resultId };
  } catch (error) {
    console.error('Error recording test result:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to record result',
    };
  }
}

/**
 * Get variant statistics
 */
export async function getVariantStats(testId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const stats = await service.getVariantStats(testId, orgId);

    return { success: true, data: stats };
  } catch (error) {
    console.error('Error fetching variant stats:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch stats',
    };
  }
}

/**
 * Calculate statistical significance
 */
export async function calculateTestSignificance(
  testId: string,
  controlVariantId: string,
  testVariantId: string,
  metric: string
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const significance = await service.calculateSignificance(
      testId,
      controlVariantId,
      testVariantId,
      metric,
      orgId
    );

    return { success: true, data: significance };
  } catch (error) {
    console.error('Error calculating significance:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to calculate significance',
    };
  }
}

/**
 * Analyze test and determine winner
 */
export async function analyzeTestWinner(testId: string) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTestService();

    const analysis = await service.analyzeWinner(testId, orgId, user.id);

    return { success: true, data: analysis };
  } catch (error) {
    console.error('Error analyzing winner:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to analyze winner',
    };
  }
}

/**
 * Get winner analysis for a test
 */
export async function getTestWinnerAnalysis(testId: string) {
  try {
    await getUserOrgContext();
    const service = getPromptTestService();

    const analysis = await service.getWinnerAnalysis(testId);

    return { success: true, data: analysis };
  } catch (error) {
    console.error('Error fetching winner analysis:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch analysis',
    };
  }
}
