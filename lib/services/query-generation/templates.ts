/**
 * Query Templates for Enhanced Query Generation
 * Feature 3: Week 4-6 Implementation
 *
 * Ported from SemanticIQ's template system
 */

import type { FunnelStage, UserIntent } from '@/types/query-generation';

/**
 * Canonical vocabulary for taxonomy
 */
export const FUNNELS: FunnelStage[] = [
  'awareness',
  'consideration',
  'evaluation',
  'purchase',
  'post_purchase',
];

export const INTENTS: UserIntent[] = [
  'learn_concept',
  'solve_problem',
  'compare_options',
  'evaluate_product',
  'buy_product',
  'troubleshoot',
  'get_inspired',
  'explore_topic',
];

/**
 * Base query templates (general-purpose)
 */
function getBaseQueryTemplates(): string[] {
  return [
    'what is {term}',
    'benefits of {term}',
    'pros and cons of {term}',
    'risks or downsides of {term}',
    'how does {term} work',
    'latest trends in {term}',
    'best {term}',
    '{term} vs alternatives',
    'alternatives to {term}',
    'how to choose {term}',
    'common issues with {term}',
    'cost of {term}',
    'is {term} worth it',
    'buy {term} online',
    '{term} setup guide',
    'how to fix {term} problems',
  ];
}

/**
 * Funnel-specific query templates
 */
function getFunnelQueryTemplates(funnel: FunnelStage): string[] {
  switch (funnel) {
    case 'awareness':
      return [
        'intro to {term}',
        'what is {term} used for',
        'benefits of {term} for beginners',
        '{term} explained simply',
      ];

    case 'consideration':
      return [
        '{term} buying guide',
        '{term} features to look for',
        '{term} vs {term} alternatives',
        'who should use {term}',
      ];

    case 'evaluation':
      return [
        'best {term} 2025 reviews',
        '{term} reliability and issues',
        '{term} specifications and performance',
        'is {term} worth the price',
      ];

    case 'purchase':
      return [
        'buy {term} near me',
        '{term} coupon or discount',
        'where to buy {term} online',
        'return policy for {term}',
      ];

    case 'post_purchase':
      return [
        '{term} setup checklist',
        'how to fix {term} not working',
        '{term} maintenance tips',
        '{term} warranty and support',
      ];

    default:
      return [];
  }
}

/**
 * Intent-specific query templates
 */
function getIntentQueryTemplates(intent: UserIntent): string[] {
  switch (intent) {
    case 'learn_concept':
      return ['explain {term} with examples', 'history of {term}', '{term} terminology'];

    case 'solve_problem':
      return ['how to solve {term} issues', 'quick fix for {term}', 'root cause of {term}'];

    case 'compare_options':
      return ['{term} vs {term} competitor', 'top alternatives to {term}', 'which {term} is best'];

    case 'evaluate_product':
      return ['{term} hands-on review', '{term} user feedback', '{term} pros and cons'];

    case 'buy_product':
      return ['best price for {term}', '{term} deals today', '{term} in stock'];

    case 'troubleshoot':
      return ['{term} error codes', '{term} not working after update', 'reset {term} steps'];

    case 'get_inspired':
      return ['{term} ideas', 'creative uses for {term}', '{term} inspiration gallery'];

    case 'explore_topic':
      return ['deep dive on {term}', 'advanced guide to {term}', '{term} research roundup'];

    default:
      return [];
  }
}

/**
 * Get all templates for a given funnel and intent
 * Merges base + funnel + intent templates with deduplication
 */
export function getQueryTemplates(funnel: FunnelStage, intent: UserIntent): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  // Merge all template groups
  const allTemplates = [
    ...getBaseQueryTemplates(),
    ...getFunnelQueryTemplates(funnel),
    ...getIntentQueryTemplates(intent),
  ];

  // Deduplicate while preserving order
  for (const template of allTemplates) {
    if (!seen.has(template)) {
      seen.add(template);
      merged.push(template);
    }
  }

  return merged;
}

/**
 * Generate queries from templates by substituting keyphrases
 */
export function generateTemplateQueries(
  templates: string[],
  keyphrases: string[]
): string[] {
  const queries: string[] = [];

  for (const template of templates) {
    for (const keyphrase of keyphrases) {
      // Replace {term} placeholder with keyphrase
      const query = template.replace(/{term}/g, keyphrase);
      queries.push(query.toLowerCase());
    }
  }

  return queries;
}
