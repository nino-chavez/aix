/**
 * Example queries for each journey stage
 * Used to initialize embedding-based classifier
 */

import type { JourneyStage } from '@/types';

export const EXAMPLE_QUERIES: { [key in JourneyStage]: string[] } = {
  awareness: [
    'What causes high employee turnover in tech companies?',
    'Why do startups struggle with scaling infrastructure?',
    'What are the biggest cybersecurity risks for financial services?',
    'Signs your sales team is underperforming',
    'Hidden costs of technical debt in software development',
    'What are common data quality issues in analytics?',
    'Why is customer acquisition cost increasing?',
    'What makes software development projects fail?',
    'Risks of ignoring cloud security best practices',
    'Impact of poor onboarding on employee retention',
    'What are the symptoms of an inefficient development process?',
    'Why do companies struggle with digital transformation?',
    'What causes slow website performance?',
    'Biggest challenges in remote team management',
    'What are the consequences of outdated legacy systems?',
  ],
  consideration: [
    'How to reduce employee turnover in tech teams',
    'Ways to improve software development velocity',
    'Best practices for cloud security implementation',
    'Strategies for improving customer retention',
    'How to implement DevOps in a traditional organization',
    'Approaches to reducing technical debt',
    'Methods for improving data quality',
    'Framework for evaluating marketing automation tools',
    'How long does it take to implement CI/CD pipeline?',
    'What resources are needed for security compliance?',
    'Common mistakes when migrating to cloud',
    'Creating a customer success program',
    'Building a scalable data infrastructure',
    'Expected ROI from sales enablement platform',
    'How to improve API performance',
  ],
  decision: [
    'Compare Datadog vs New Relic for monitoring',
    'Best project management tool for remote teams',
    'Which CRM is best for B2B SaaS companies?',
    'How to integrate Stripe with Salesforce',
    'Step by step guide to implementing SSO',
    'Pricing for enterprise monitoring solutions',
    'Migrating from Jenkins to GitHub Actions',
    'How to set up Kubernetes cluster on AWS',
    'Best configuration for PostgreSQL in production',
    'How to fix memory leaks in Node.js applications',
    'Optimizing database queries for large datasets',
    'Training developers on React best practices',
    'Essential features in a CI/CD platform',
    'Auth0 vs Okta for authentication',
    'How to troubleshoot slow API response times',
  ],
};

/**
 * Get all example queries
 */
export function getAllExamples(): string[] {
  return [...EXAMPLE_QUERIES.awareness, ...EXAMPLE_QUERIES.consideration, ...EXAMPLE_QUERIES.decision];
}

/**
 * Get examples for a specific stage
 */
export function getExamplesByStage(stage: JourneyStage): string[] {
  return EXAMPLE_QUERIES[stage];
}
