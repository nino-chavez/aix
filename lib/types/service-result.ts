/**
 * ServiceResult<T> Pattern
 *
 * Provides consistent error handling across all services.
 * This pattern ensures type-safe error handling and eliminates the need for try-catch
 * blocks in service consumers.
 *
 * Benefits:
 * - Type safety for both success and error cases
 * - Consistent error structure across all services
 * - No exceptions thrown - all errors are returned as values
 * - Clear separation between success and failure states
 */

export type ServiceResult<T> =
  | {
      success: true;
      data: T;
      error?: never;
    }
  | {
      success: false;
      data?: never;
      error: {
        code: string;
        message: string;
        details?: unknown;
      };
    };

/**
 * Error codes used across services
 */
export const ServiceErrorCodes = {
  // General errors
  INVALID_PARAMETERS: 'INVALID_PARAMETERS',
  NO_CLIENT: 'NO_CLIENT',
  DATABASE_ERROR: 'DATABASE_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',

  // Authentication and authorization errors
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  RLS_BYPASS_FAILED: 'RLS_BYPASS_FAILED',
  SERVICE_ROLE_AUTH_FAILED: 'SERVICE_ROLE_AUTH_FAILED',

  // Database errors
  DATABASE_CONNECTION_FAILED: 'DATABASE_CONNECTION_FAILED',
  TRANSACTION_FAILED: 'TRANSACTION_FAILED',
  CONSTRAINT_VIOLATION: 'CONSTRAINT_VIOLATION',

  // Resource errors
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',

  // Operational errors
  TIMEOUT: 'TIMEOUT',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ServiceErrorCode =
  (typeof ServiceErrorCodes)[keyof typeof ServiceErrorCodes];

/**
 * Helper functions for creating ServiceResult instances
 */
export const ServiceResult = {
  /**
   * Create a successful ServiceResult
   */
  success: <T>(data: T): ServiceResult<T> => ({
    success: true,
    data,
  }),

  /**
   * Create a failed ServiceResult
   */
  error: <T>(
    code: ServiceErrorCode,
    message: string,
    details?: unknown
  ): ServiceResult<T> => ({
    success: false,
    error: {
      code,
      message,
      details,
    },
  }),

  /**
   * Create an error from a caught exception
   */
  fromError: <T>(
    error: unknown,
    code: ServiceErrorCode,
    message: string
  ): ServiceResult<T> => ({
    success: false,
    error: {
      code,
      message,
      details: {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      },
    },
  }),
};

/**
 * Type guard to check if a ServiceResult is successful
 */
export function isServiceSuccess<T>(
  result: ServiceResult<T>
): result is Extract<ServiceResult<T>, { success: true }> {
  return result.success;
}

/**
 * Type guard to check if a ServiceResult is an error
 */
export function isServiceError<T>(
  result: ServiceResult<T>
): result is Extract<ServiceResult<T>, { success: false }> {
  return !result.success;
}

/**
 * Map a ServiceResult to another type, preserving error state
 */
export function mapServiceResult<T, U>(
  result: ServiceResult<T>,
  mapper: (data: T) => U
): ServiceResult<U> {
  if (result.success) {
    return ServiceResult.success(mapper(result.data));
  }
  return result as ServiceResult<U>;
}

/**
 * Chain ServiceResult operations (similar to Promise.then)
 */
export async function chainServiceResult<T, U>(
  result: ServiceResult<T>,
  next: (data: T) => Promise<ServiceResult<U>>
): Promise<ServiceResult<U>> {
  if (result.success) {
    return next(result.data);
  }
  return result as ServiceResult<U>;
}
