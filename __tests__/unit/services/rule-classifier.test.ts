/**
 * Unit tests for Rule-based Journey Classifier
 */

import { RuleClassifier } from '@/lib/services/rule-classifier';

describe('RuleClassifier', () => {
  let classifier: RuleClassifier;

  beforeEach(() => {
    classifier = new RuleClassifier();
  });

  describe('Awareness Stage Classification', () => {
    it('should classify "what is" questions as awareness', () => {
      const result = classifier.classify('What is technical debt in software development?');
      expect(result?.stage).toBe('awareness');
      expect(result?.confidence).toBeGreaterThan(0.6);
    });

    it('should classify "why do" questions as awareness', () => {
      const result = classifier.classify('Why do startups struggle with scaling?');
      expect(result?.stage).toBe('awareness');
    });

    it('should classify "risks of" questions as awareness', () => {
      const result = classifier.classify('What are the risks of ignoring security?');
      expect(result?.stage).toBe('awareness');
    });
  });

  describe('Consideration Stage Classification', () => {
    it('should classify "how to solve" questions as consideration', () => {
      const result = classifier.classify('How to solve customer churn in SaaS?');
      expect(result?.stage).toBe('consideration');
    });

    it('should classify "ways to improve" questions as consideration', () => {
      const result = classifier.classify('Ways to improve code quality in large teams');
      expect(result?.stage).toBe('consideration');
    });

    it('should classify "strategies for" questions as consideration', () => {
      const result = classifier.classify('Strategies for improving team velocity');
      expect(result?.stage).toBe('consideration');
    });
  });

  describe('Decision Stage Classification', () => {
    it('should classify "compare" questions as decision', () => {
      const result = classifier.classify('Compare React vs Vue for large applications');
      expect(result?.stage).toBe('decision');
    });

    it('should classify "best X for Y" questions as decision', () => {
      const result = classifier.classify('Best monitoring tool for microservices');
      expect(result?.stage).toBe('decision');
    });

    it('should classify "how to setup" questions as decision', () => {
      const result = classifier.classify('How to setup CI/CD pipeline with GitHub Actions');
      expect(result?.stage).toBe('decision');
    });
  });

  describe('Confidence Scoring', () => {
    it('should have higher confidence with multiple matched rules', () => {
      const result = classifier.classify(
        'Best practices for how to implement security'
      );
      // Should match both "best practices" and "how to implement"
      expect(result?.confidence).toBeGreaterThanOrEqual(0.85);
    });
  });

  describe('Edge Cases', () => {
    it('should return null for queries with no matching patterns', () => {
      const result = classifier.classify('random text without patterns');
      expect(result).toBeNull();
    });

    it('should handle empty strings', () => {
      const result = classifier.classify('');
      expect(result).toBeNull();
    });
  });
});
