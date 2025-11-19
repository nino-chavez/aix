/**
 * Collection Templates Service
 *
 * Provides pre-built and user-defined collection templates
 */

import type { QueryCollection } from '@/types/query-generation';

export interface CollectionTemplate {
  id: string;
  name: string;
  description: string;
  suggestedKeyphrases: string[];
  suggestedTags: string[];
  category?: string;
  isSystemTemplate: boolean;
}

/**
 * System templates (industry-agnostic, user-customizable)
 */
export const SYSTEM_TEMPLATES: CollectionTemplate[] = [
  {
    id: 'customer-acquisition',
    name: 'Customer Acquisition Queries',
    description: 'Queries focused on acquiring new customers',
    suggestedKeyphrases: ['pricing', 'features', 'benefits', 'comparison'],
    suggestedTags: ['sales', 'marketing', 'lead-gen'],
    category: 'business_function',
    isSystemTemplate: true,
  },
  {
    id: 'customer-support',
    name: 'Customer Support Queries',
    description: 'Queries related to customer support and troubleshooting',
    suggestedKeyphrases: ['help', 'support', 'troubleshooting', 'how to'],
    suggestedTags: ['service', 'support', 'troubleshooting'],
    category: 'business_function',
    isSystemTemplate: true,
  },
  {
    id: 'product-research',
    name: 'Product Research Queries',
    description: 'Queries for product research and evaluation',
    suggestedKeyphrases: ['review', 'comparison', 'features', 'specifications'],
    suggestedTags: ['research', 'comparison', 'evaluation'],
    category: 'business_function',
    isSystemTemplate: true,
  },
  {
    id: 'location-based',
    name: 'Location-Based Queries',
    description: 'Queries that include location variables',
    suggestedKeyphrases: ['near me', 'in [location]', 'local'],
    suggestedTags: ['local', 'geographic', 'location'],
    category: 'business_function',
    isSystemTemplate: true,
  },
];

/**
 * Get all available templates (system + user-defined)
 */
export function getAvailableTemplates(
  userTemplates: CollectionTemplate[] = []
): CollectionTemplate[] {
  return [...SYSTEM_TEMPLATES, ...userTemplates];
}

/**
 * Get template by ID
 */
export function getTemplateById(
  templateId: string,
  userTemplates: CollectionTemplate[] = []
): CollectionTemplate | null {
  const allTemplates = getAvailableTemplates(userTemplates);
  return allTemplates.find((t) => t.id === templateId) || null;
}

/**
 * Create a collection from a template
 */
export function createCollectionFromTemplate(
  template: CollectionTemplate,
  customizations?: {
    name?: string;
    description?: string;
    keyphrases?: string[];
    tags?: string[];
  }
): Partial<QueryCollection> & {
  suggestedKeyphrases: string[];
  suggestedTags: string[];
} {
  return {
    name: customizations?.name || template.name,
    description: customizations?.description || template.description,
    suggestedKeyphrases: customizations?.keyphrases || template.suggestedKeyphrases,
    suggestedTags: customizations?.tags || template.suggestedTags,
    metadata: {
      template_id: template.id,
      created_from_template: true,
    },
  };
}

/**
 * Save a collection as a template
 */
export function saveCollectionAsTemplate(
  collection: QueryCollection,
  keyphrases: string[],
  tags: string[]
): CollectionTemplate {
  return {
    id: `user-${collection.id}`,
    name: `${collection.name} Template`,
    description: collection.description || `Template based on ${collection.name}`,
    suggestedKeyphrases: keyphrases,
    suggestedTags: tags,
    category: 'custom',
    isSystemTemplate: false,
  };
}

