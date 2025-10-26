/**
 * Schema.org Validation Service
 * Phase 8: Source Intelligence - Week 2
 *
 * Validate JSON-LD structured data against Schema.org schemas
 */

import type {
  SchemaValidationResult,
  ValidationError,
  SchemaType,
} from '@/types/structured-data';
import {
  SCHEMA_REQUIRED_FIELDS,
  SCHEMA_OPTIONAL_FIELDS,
  hasField,
  normalizeSchemaType,
} from '@/types/structured-data';

// =====================================================
// Validation Functions
// =====================================================

/**
 * Validate JSON-LD data against Schema.org schema
 */
export function validateSchema(
  data: Record<string, unknown>,
  schemaType?: SchemaType
): SchemaValidationResult {
  console.log('[Schema Validation] Validating schema type:', schemaType || 'auto-detect');

  // Auto-detect schema type if not provided
  const detectedType = schemaType || (data['@type'] ? normalizeSchemaType(data['@type'] as string) : 'Other');

  console.log('[Schema Validation] Detected type:', detectedType);

  // Get required and optional fields for this schema type
  const requiredFields = SCHEMA_REQUIRED_FIELDS[detectedType] || [];
  const optionalFields = SCHEMA_OPTIONAL_FIELDS[detectedType] || [];

  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  const requiredFieldsPresent: string[] = [];
  const requiredFieldsMissing: string[] = [];
  const optionalFieldsPresent: string[] = [];

  // Validate required fields
  for (const field of requiredFields) {
    if (hasField(data, field)) {
      requiredFieldsPresent.push(field);
    } else {
      requiredFieldsMissing.push(field);
      errors.push({
        field,
        message: `Required field "${field}" is missing`,
        severity: 'error',
        schemaType: detectedType,
      });
    }
  }

  // Check optional fields (warnings if missing)
  for (const field of optionalFields) {
    if (hasField(data, field)) {
      optionalFieldsPresent.push(field);
    } else {
      warnings.push({
        field,
        message: `Recommended field "${field}" is missing`,
        severity: 'warning',
        schemaType: detectedType,
      });
    }
  }

  // Additional validation rules
  validateAdditionalRules(data, detectedType, errors, warnings);

  // Calculate scores
  const completenessScore = requiredFields.length > 0
    ? Math.round((requiredFieldsPresent.length / requiredFields.length) * 100)
    : 100;

  const richnessScore = optionalFields.length > 0
    ? Math.round((optionalFieldsPresent.length / optionalFields.length) * 100)
    : 100;

  const isValid = errors.length === 0;

  console.log('[Schema Validation] Validation complete:', {
    isValid,
    errors: errors.length,
    warnings: warnings.length,
    completenessScore,
    richnessScore,
  });

  return {
    isValid,
    schemaType: detectedType,
    errors,
    warnings,
    requiredFieldsPresent,
    requiredFieldsMissing,
    optionalFieldsPresent,
    completenessScore,
    richnessScore,
  };
}

/**
 * Additional validation rules for specific schema types
 */
function validateAdditionalRules(
  data: Record<string, unknown>,
  schemaType: SchemaType,
  errors: ValidationError[],
  warnings: ValidationError[]
): void {
  // Article validation
  if (['Article', 'BlogPosting', 'NewsArticle'].includes(schemaType)) {
    // Validate author format
    if (data.author) {
      const author = data.author;
      if (typeof author === 'object' && author !== null) {
        const authorObj = author as Record<string, unknown>;
        if (!authorObj['@type'] || !authorObj.name) {
          warnings.push({
            field: 'author',
            message: 'Author should have @type and name properties',
            severity: 'warning',
            schemaType,
          });
        }
      } else if (typeof author !== 'string') {
        warnings.push({
          field: 'author',
          message: 'Author should be a Person object or string',
          severity: 'warning',
          schemaType,
        });
      }
    }

    // Validate datePublished format
    if (data.datePublished && typeof data.datePublished === 'string') {
      if (!isValidISODate(data.datePublished as string)) {
        errors.push({
          field: 'datePublished',
          message: 'datePublished must be a valid ISO 8601 date',
          severity: 'error',
          schemaType,
        });
      }
    }
  }

  // Product validation
  if (schemaType === 'Product') {
    // Validate offers
    if (data.offers) {
      const offers = data.offers;
      if (typeof offers === 'object' && offers !== null) {
        const offersObj = offers as Record<string, unknown>;
        if (!offersObj.price && !offersObj.priceRange) {
          warnings.push({
            field: 'offers',
            message: 'Offers should include price or priceRange',
            severity: 'warning',
            schemaType,
          });
        }
      }
    }

    // Validate image
    if (data.image) {
      const image = data.image;
      if (Array.isArray(image)) {
        if (image.length === 0) {
          warnings.push({
            field: 'image',
            message: 'Image array should not be empty',
            severity: 'warning',
            schemaType,
          });
        }
      } else if (typeof image === 'string') {
        if (!isValidUrl(image)) {
          errors.push({
            field: 'image',
            message: 'Image URL is not valid',
            severity: 'error',
            schemaType,
          });
        }
      }
    }
  }

  // Organization validation
  if (schemaType === 'Organization' || schemaType === 'LocalBusiness') {
    // Validate address format
    if (data.address) {
      const address = data.address;
      if (typeof address === 'object' && address !== null) {
        const addressObj = address as Record<string, unknown>;
        if (!addressObj['@type']) {
          warnings.push({
            field: 'address',
            message: 'Address should have @type: PostalAddress',
            severity: 'warning',
            schemaType,
          });
        }
      } else if (typeof address !== 'string') {
        warnings.push({
          field: 'address',
          message: 'Address should be a PostalAddress object or string',
          severity: 'warning',
          schemaType,
        });
      }
    }
  }

  // Review validation
  if (schemaType === 'Review') {
    // Validate reviewRating
    if (data.reviewRating) {
      const rating = data.reviewRating;
      if (typeof rating === 'object' && rating !== null) {
        const ratingObj = rating as Record<string, unknown>;
        if (!ratingObj.ratingValue) {
          errors.push({
            field: 'reviewRating',
            message: 'reviewRating must include ratingValue',
            severity: 'error',
            schemaType,
          });
        }
      }
    }
  }

  // Event validation
  if (schemaType === 'Event') {
    // Validate startDate format
    if (data.startDate && typeof data.startDate === 'string') {
      if (!isValidISODate(data.startDate as string)) {
        errors.push({
          field: 'startDate',
          message: 'startDate must be a valid ISO 8601 date',
          severity: 'error',
          schemaType,
        });
      }
    }

    // Validate location
    if (data.location) {
      const location = data.location;
      if (typeof location === 'object' && location !== null) {
        const locationObj = location as Record<string, unknown>;
        if (!locationObj['@type']) {
          warnings.push({
            field: 'location',
            message: 'Location should have @type: Place',
            severity: 'warning',
            schemaType,
          });
        }
      }
    }
  }
}

/**
 * Validate ISO 8601 date format
 */
function isValidISODate(dateString: string): boolean {
  // Basic ISO 8601 validation
  const isoRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?)?$/;
  if (!isoRegex.test(dateString)) {
    return false;
  }

  // Check if date is valid
  const date = new Date(dateString);
  return !isNaN(date.getTime());
}

/**
 * Validate URL format
 */
function isValidUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// =====================================================
// Quality Scoring
// =====================================================

/**
 * Calculate overall quality score
 *
 * Algorithm:
 * - Completeness (required fields): 60%
 * - Richness (optional fields): 30%
 * - Error-free: 10%
 */
export function calculateQualityScore(validation: SchemaValidationResult): number {
  const completenessWeight = 0.6;
  const richnessWeight = 0.3;
  const errorFreeWeight = 0.1;

  const errorFreeScore = validation.errors.length === 0 ? 100 : 0;

  const qualityScore =
    validation.completenessScore * completenessWeight +
    validation.richnessScore * richnessWeight +
    errorFreeScore * errorFreeWeight;

  return Math.round(qualityScore);
}

// =====================================================
// Batch Validation
// =====================================================

/**
 * Validate multiple structured data items
 */
export function batchValidateSchemas(
  items: Array<{ schemaType: SchemaType; data: Record<string, unknown> }>
): SchemaValidationResult[] {
  console.log('[Schema Validation] Batch validating', items.length, 'items');

  const results = items.map((item) => validateSchema(item.data, item.schemaType));

  console.log('[Schema Validation] Batch validation complete');

  return results;
}

// =====================================================
// Error Aggregation
// =====================================================

/**
 * Aggregate errors from multiple validation results
 */
export function aggregateErrors(
  validations: SchemaValidationResult[]
): Array<{ field: string; message: string; count: number }> {
  const errorMap = new Map<string, { message: string; count: number }>();

  for (const validation of validations) {
    for (const error of validation.errors) {
      const key = `${error.field}:${error.message}`;

      if (errorMap.has(key)) {
        const existing = errorMap.get(key)!;
        existing.count++;
      } else {
        errorMap.set(key, {
          message: error.message,
          count: 1,
        });
      }
    }
  }

  // Convert to array and sort by count (descending)
  return Array.from(errorMap.entries())
    .map(([key, value]) => ({
      field: key.split(':')[0],
      message: value.message,
      count: value.count,
    }))
    .sort((a, b) => b.count - a.count);
}
