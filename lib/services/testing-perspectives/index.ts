/**
 * Testing Perspectives Module
 * Phase 3: Multi-Perspective Testing System
 *
 * Export all testing perspective components
 */

export { MultiPerspectiveTestingService } from './multi-perspective-testing-service';
export {
  PERSPECTIVE_CONFIGS,
  getPerspectiveConfig,
  getAllPerspectiveConfigs,
  getRecommendedPerspectives,
} from './perspective-configs';

// Re-export types and enum for convenience
export { TestingPerspective } from '@/types/testing-perspective';
export type {
  PerspectiveConfig,
  PerspectiveTestResult,
  MultiPerspectiveResult,
  BatchMultiPerspectiveResult,
  SegmentAnalysis,
} from '@/types/testing-perspective';
