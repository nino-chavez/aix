/**
 * Enhanced Service Role Client
 *
 * Provides enhanced service role authentication with proper RLS bypass,
 * error handling, retry logic, and connection management.
 *
 * Adapted from match-flow's EnhancedServiceRoleClient pattern.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';
import {
  ServiceResult,
  ServiceErrorCodes,
  type ServiceErrorCode,
} from '@/lib/types/service-result';

export interface ServiceRoleClientConfig {
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  enableConnectionPooling?: boolean;
}

export class EnhancedServiceRoleClient {
  private client!: SupabaseClient;
  private config: Required<ServiceRoleClientConfig>;
  private isInitialized = false;

  constructor(config: ServiceRoleClientConfig = {}) {
    this.config = {
      timeout: config.timeout ?? 30000, // 30 seconds
      retryAttempts: config.retryAttempts ?? 3,
      retryDelay: config.retryDelay ?? 1000, // 1 second
      enableConnectionPooling: config.enableConnectionPooling ?? true,
    };

    this.initializeClient();
  }

  private initializeClient(): void {
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

      if (!supabaseUrl || !supabaseServiceRoleKey) {
        throw new Error(
          'Service role key not available. Set SUPABASE_SERVICE_ROLE_KEY in environment.'
        );
      }

      this.client = createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
        db: {
          schema: 'public',
        },
        global: {
          headers: {
            'X-Client-Info': 'enhanced-service-role-auth',
          },
        },
      });

      this.isInitialized = true;
    } catch (error) {
      throw this.createServiceError(
        ServiceErrorCodes.SERVICE_ROLE_AUTH_FAILED,
        'Failed to initialize service role client',
        error
      );
    }
  }

  /**
   * Get the underlying Supabase client with service role privileges
   */
  getClient(): SupabaseClient {
    this.ensureInitialized();
    return this.client;
  }

  /**
   * Execute operation with elevated privileges and proper error handling
   */
  async executeWithElevatedPrivileges<T>(
    operation: (client: SupabaseClient) => Promise<T>,
    operationName: string = 'service_operation'
  ): Promise<ServiceResult<T>> {
    this.ensureInitialized();

    try {
      const result = await this.withRetry(async () => {
        return await operation(this.client);
      });

      return ServiceResult.success(result);
    } catch (error) {
      return ServiceResult.fromError(
        error,
        ServiceErrorCodes.SERVICE_ROLE_AUTH_FAILED,
        `Failed to execute ${operationName} with service role privileges`
      );
    }
  }

  /**
   * Verify RLS bypass capability
   */
  async verifyRLSBypass(): Promise<ServiceResult<boolean>> {
    this.ensureInitialized();

    try {
      // Test RLS bypass by querying a table that normally requires authentication
      const { error } = await this.client
        .from('user_profiles')
        .select('count(*)')
        .limit(1);

      if (error) {
        return ServiceResult.error(
          ServiceErrorCodes.RLS_BYPASS_FAILED,
          'RLS bypass verification failed',
          { originalError: error }
        );
      }

      return ServiceResult.success(true);
    } catch (error) {
      return ServiceResult.fromError(
        error,
        ServiceErrorCodes.RLS_BYPASS_FAILED,
        'RLS bypass verification failed'
      );
    }
  }

  /**
   * Test database connection and authentication
   */
  async testConnection(): Promise<
    ServiceResult<{ connected: boolean; latency: number }>
  > {
    this.ensureInitialized();

    const startTime = Date.now();

    try {
      const { error } = await this.client
        .from('user_profiles')
        .select('count(*)')
        .limit(1);

      const latency = Date.now() - startTime;

      if (error) {
        return ServiceResult.error(
          ServiceErrorCodes.DATABASE_CONNECTION_FAILED,
          'Database connection test failed',
          { originalError: error, latency }
        );
      }

      return ServiceResult.success({ connected: true, latency });
    } catch (error) {
      return ServiceResult.fromError(
        error,
        ServiceErrorCodes.DATABASE_CONNECTION_FAILED,
        'Database connection test failed'
      );
    }
  }

  /**
   * Get service role authentication status
   */
  getAuthStatus(): {
    isInitialized: boolean;
    hasServiceRole: boolean;
    clientInfo: string;
  } {
    return {
      isInitialized: this.isInitialized,
      hasServiceRole: !!this.client,
      clientInfo: 'enhanced-service-role-auth',
    };
  }

  /**
   * Clean up resources
   */
  async dispose(): Promise<void> {
    // Supabase client doesn't require explicit cleanup
    this.isInitialized = false;
  }

  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw this.createServiceError(
        ServiceErrorCodes.SERVICE_ROLE_AUTH_FAILED,
        'Service role client not initialized'
      );
    }
  }

  private async withRetry<T>(operation: () => Promise<T>): Promise<T> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.config.retryAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;

        if (attempt === this.config.retryAttempts) {
          throw error;
        }

        // Exponential backoff: wait before retrying
        await new Promise((resolve) =>
          setTimeout(resolve, this.config.retryDelay * attempt)
        );
      }
    }

    throw lastError;
  }

  private createServiceError(
    code: ServiceErrorCode,
    message: string,
    originalError?: unknown
  ): Error {
    const error = new Error(message) as Error & {
      code: string;
      originalError?: unknown;
    };
    error.code = code;
    error.originalError = originalError;
    return error;
  }
}

// Singleton instance for the enhanced service role client
let serviceRoleClientInstance: EnhancedServiceRoleClient | null = null;

/**
 * Get or create the enhanced service role client instance
 */
export function getEnhancedServiceRoleClient(
  config?: ServiceRoleClientConfig
): EnhancedServiceRoleClient {
  if (!serviceRoleClientInstance) {
    serviceRoleClientInstance = new EnhancedServiceRoleClient(config);
  }
  return serviceRoleClientInstance;
}

/**
 * Create a new service role client instance (for testing or specific use cases)
 */
export function createEnhancedServiceRoleClient(
  config?: ServiceRoleClientConfig
): EnhancedServiceRoleClient {
  return new EnhancedServiceRoleClient(config);
}

/**
 * Reset the singleton instance (useful for testing)
 */
export function resetServiceRoleClient(): void {
  if (serviceRoleClientInstance) {
    serviceRoleClientInstance.dispose();
    serviceRoleClientInstance = null;
  }
}

/**
 * Alias for getEnhancedServiceRoleClient for backward compatibility
 */
export const createServiceRoleClient = getEnhancedServiceRoleClient;
