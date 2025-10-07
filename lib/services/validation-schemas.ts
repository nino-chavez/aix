/**
 * Zod validation schemas for service inputs
 */

import { z } from 'zod';

/**
 * Query generation request schema
 */
export const QueryGenerationRequestSchema = z.object({
  personaIds: z
    .array(z.string().min(1, 'Persona ID cannot be empty'))
    .min(1, 'At least one persona ID is required')
    .max(50, 'Maximum 50 personas per request'),

  businessContext: z
    .string()
    .min(10, 'Business context must be at least 10 characters')
    .max(1000, 'Business context must not exceed 1000 characters'),

  industry: z
    .string()
    .min(2, 'Industry must be at least 2 characters')
    .optional(),

  problem: z
    .string()
    .min(5, 'Problem must be at least 5 characters')
    .optional(),

  challenge: z
    .string()
    .min(5, 'Challenge must be at least 5 characters')
    .optional(),

  department: z
    .string()
    .min(2, 'Department must be at least 2 characters')
    .optional(),

  metric: z
    .string()
    .min(2, 'Metric must be at least 2 characters')
    .optional(),

  goal: z
    .string()
    .min(5, 'Goal must be at least 5 characters')
    .optional(),

  queriesPerPersona: z
    .number()
    .int('Queries per persona must be an integer')
    .min(1, 'Minimum 1 query per persona')
    .max(100, 'Maximum 100 queries per persona')
    .optional(),

  deduplicate: z
    .boolean()
    .optional(),

  useCache: z
    .boolean()
    .optional(),
});

/**
 * Type-safe validated request
 */
export type ValidatedQueryGenerationRequest = z.infer<typeof QueryGenerationRequestSchema>;

/**
 * Validation error formatter
 */
export function formatValidationErrors(error: z.ZodError): string {
  const errors = error.errors.map((err) => {
    const path = err.path.join('.');
    return `  • ${path}: ${err.message}`;
  });

  return `Validation failed:\n${errors.join('\n')}`;
}
