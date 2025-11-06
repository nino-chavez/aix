/**
 * Brand Alert Query Executor
 * Executes sample queries for brand alert checking
 * P1-021: Brand Alerts
 * Stream 6: Notifications & Alerts
 */

import { createLLMClient } from '@/lib/api/llm-client-factory';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { LLMDatabaseService } from '@/lib/services/llm-database-service';

export interface QueryResponse {
  queryId: string;
  provider: LLMProvider;
  responseText: string;
  cost: number;
  latencyMs: number;
}

/**
 * Execute a sample query across configured LLM providers
 * Used by brand alert scheduler to check for brand mentions
 */
export async function executeSampleQuery(
  queryText: string,
  organizationId: string
): Promise<QueryResponse[]> {
  // Default to Claude for brand monitoring queries
  // Can be expanded to check multiple providers
  const providers: LLMProvider[] = ['claude'];

  const responses: QueryResponse[] = [];

  // Get Supabase configuration
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Supabase configuration missing');
  }

  // Initialize database service
  const dbService = new LLMDatabaseService(supabaseUrl, serviceRoleKey);

  for (const provider of providers) {
    try {
      // Create LLM client
      const client = await createLLMClient(provider);

      const startTime = Date.now();

      // Execute query
      const result = await client.generateAnswer(queryText, {
        extractCitations: true,
      });

      const latencyMs = Date.now() - startTime;

      // Save to database
      const queryId = crypto.randomUUID();

      await dbService.saveQueryResult({
        queryId,
        queryText,
        provider,
        responseText: result.answer,
        model: result.model || 'unknown',
        cost: result.cost || 0,
        tokensInput: result.tokensUsed?.input || 0,
        tokensOutput: result.tokensUsed?.output || 0,
        latencyMs,
        citations: result.citations || [],
        organizationId,
        metadata: {
          source: 'brand_alert_scheduler',
          timestamp: new Date().toISOString(),
        },
      });

      responses.push({
        queryId,
        provider,
        responseText: result.answer,
        cost: result.cost || 0,
        latencyMs,
      });
    } catch (error) {
      console.error(`Failed to execute query on ${provider}:`, error);
      // Continue with other providers even if one fails
    }
  }

  if (responses.length === 0) {
    throw new Error('No responses received from any provider');
  }

  return responses;
}
