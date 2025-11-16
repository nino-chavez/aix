/**
 * Server actions for API key management
 * Handles encrypted storage and retrieval of LLM provider API keys
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';

export type Provider = 'anthropic' | 'openai' | 'google' | 'perplexity';

export interface ApiKey {
  id: string;
  org_id: string;
  provider: Provider;
  key_name: string | null;
  is_active: boolean;
  created_at: string;
  created_by: string;
  last_used_at: string | null;
  masked_key: string; // Last 4 characters for display
}

const ENCRYPTION_ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * Get encryption key for organization
 * In production, this should use a key management service (KMS)
 */
function getEncryptionKey(orgId: string): Buffer {
  const secret = process.env.API_KEY_ENCRYPTION_SECRET;
  if (!secret) {
    throw new Error('API_KEY_ENCRYPTION_SECRET environment variable not set');
  }

  // Derive a unique key for each organization
  return crypto.pbkdf2Sync(
    secret,
    orgId,
    100000, // iterations
    32, // key length
    'sha256'
  );
}

/**
 * Encrypt an API key and extract last 4 characters
 * Returns both encrypted key and last 4 chars for storage
 * SECURITY: Storing last 4 chars avoids decryption for display purposes
 */
function encryptApiKey(plaintext: string, orgId: string): { encrypted: string; lastFour: string } {
  const key = getEncryptionKey(orgId);
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // Combine iv + authTag + encrypted as hex string
  const encryptedKey = iv.toString('hex') + authTag.toString('hex') + encrypted;

  // Extract last 4 characters for display (before encryption)
  const lastFour = plaintext.length >= 4 ? plaintext.slice(-4) : plaintext;

  return {
    encrypted: encryptedKey,
    lastFour,
  };
}

/**
 * Decrypt an API key
 */
function decryptApiKey(ciphertext: string, orgId: string): string {
  const key = getEncryptionKey(orgId);

  // Extract iv, authTag, and encrypted data
  const iv = Buffer.from(ciphertext.slice(0, IV_LENGTH * 2), 'hex');
  const authTag = Buffer.from(
    ciphertext.slice(IV_LENGTH * 2, (IV_LENGTH + AUTH_TAG_LENGTH) * 2),
    'hex'
  );
  const encrypted = ciphertext.slice((IV_LENGTH + AUTH_TAG_LENGTH) * 2);

  const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * Mask API key for display (show only last 4 characters)
 * @unused - Reserved for future use
 */
function _maskApiKey(apiKey: string): string {
  if (apiKey.length <= 4) {
    return '****';
  }
  return '•'.repeat(apiKey.length - 4) + apiKey.slice(-4);
}

/**
 * Get all API keys for the current organization
 * SECURITY: Uses stored last_four_chars to avoid decrypting keys for display
 */
export async function getApiKeys(): Promise<{
  success: boolean;
  data?: ApiKey[];
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('api_keys')
      .select('id, org_id, provider, key_name, is_active, created_at, created_by, last_used_at, last_four_chars')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) {
      return { success: false, error: error.message };
    }

    // Build masked keys using stored last_four_chars (no decryption needed)
    const maskedKeys = (data || []).map((key) => ({
      id: key.id,
      org_id: key.org_id,
      provider: key.provider as Provider,
      key_name: key.key_name,
      is_active: key.is_active,
      created_at: key.created_at,
      created_by: key.created_by,
      last_used_at: key.last_used_at,
      // Use stored last 4 chars, no decryption required
      masked_key: key.last_four_chars ? `••••••${key.last_four_chars}` : '••••••••',
    }));

    return { success: true, data: maskedKeys };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get active API key providers for a specific organization (batched query)
 * Used for performance-sensitive checks where we only need to know which
 * providers have keys configured, not the keys themselves.
 */
export async function getActiveApiKeyProvidersForOrg(
  orgId: string
): Promise<Provider[]> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('api_keys')
      .select('provider')
      .eq('org_id', orgId)
      .eq('is_active', true);

    if (error) {
      console.error('[getActiveApiKeyProvidersForOrg] Error:', error);
      return [];
    }

    return (data || []).map((row) => row.provider as Provider);
  } catch (error) {
    console.error('[getActiveApiKeyProvidersForOrg] Unexpected error:', error);
    return [];
  }
}

/**
 * Convenience helper: get active providers for the current organization
 * Falls back to an empty list on auth or database errors.
 */
export async function getActiveProvidersForCurrentOrg(): Promise<Provider[]> {
  try {
    const { orgId } = await getUserOrgContext();
    return await getActiveApiKeyProvidersForOrg(orgId);
  } catch (error) {
    console.error('[getActiveProvidersForCurrentOrg] Error:', error);
    return [];
  }
}

/**
 * Save or update an API key
 */
export async function saveApiKey(
  provider: Provider,
  apiKey: string,
  keyName?: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId, userId, role } = await getUserOrgContext();

    // Only admins and editors can save API keys
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only administrators and editors can manage API keys',
      };
    }

    // Check rate limit for API key creation
    const { checkRateLimit, formatRateLimitError } = await import('@/lib/database/rate-limit');
    try {
      const rateLimitResult = await checkRateLimit(userId, 'api_key_creation');

      if (!rateLimitResult.allowed) {
        const errorMessage = formatRateLimitError(rateLimitResult, 'api_key_creation');
        return {
          success: false,
          error: errorMessage,
        };
      }
    } catch (rateLimitError) {
      console.error('Rate limit check error:', rateLimitError);
      // Fail open - continue if rate limit check fails
    }

    // Validate API key format (basic check)
    if (!apiKey || apiKey.trim().length < 10) {
      return {
        success: false,
        error: 'Invalid API key format',
      };
    }

    const supabase = await createClient();

    // Encrypt the API key and extract last 4 chars
    const { encrypted: encryptedKey, lastFour } = encryptApiKey(apiKey.trim(), orgId);

    // Check if key already exists for this provider
    const { data: existingKey } = await supabase
      .from('api_keys')
      .select('id')
      .eq('org_id', orgId)
      .eq('provider', provider)
      .eq('is_active', true)
      .single();

    if (existingKey) {
      // Update existing key
      const { error } = await supabase
        .from('api_keys')
        .update({
          encrypted_key: encryptedKey,
          key_name: keyName || null,
          last_four_chars: lastFour,
        })
        .eq('id', existingKey.id);

      if (error) {
        return { success: false, error: error.message };
      }
    } else {
      // Insert new key
      const { error } = await supabase.from('api_keys').insert({
        org_id: orgId,
        provider,
        encrypted_key: encryptedKey,
        key_name: keyName || null,
        last_four_chars: lastFour,
        is_active: true,
        created_by: userId,
      });

      if (error) {
        return { success: false, error: error.message };
      }
    }

    revalidatePath('/dashboard/settings/api-keys');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete an API key (soft delete)
 */
export async function deleteApiKey(keyId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Only admins can delete API keys
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only administrators can delete API keys',
      };
    }

    // Verify the key belongs to the organization before soft deleting
    const supabase = await createClient();
    const { data: key, error: checkError } = await supabase
      .from('api_keys')
      .select('id')
      .eq('id', keyId)
      .eq('org_id', orgId)
      .single();

    if (checkError || !key) {
      return {
        success: false,
        error: 'API key not found or access denied',
      };
    }

    // Use soft delete instead of hard delete
    const { softDelete } = await import('@/lib/database/soft-delete');
    const deleted = await softDelete('api_keys', keyId);

    if (!deleted) {
      return {
        success: false,
        error: 'API key not found or already deleted',
      };
    }

    revalidatePath('/dashboard/settings/api-keys');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get decrypted API key for use by services
 * NOTE: This should only be called by server-side services, never exposed to client
 */
export async function getDecryptedApiKey(
  provider: Provider
): Promise<string | null> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('api_keys')
      .select('encrypted_key')
      .eq('org_id', orgId)
      .eq('provider', provider)
      .eq('is_active', true)
      .single();

    if (error || !data) {
      return null;
    }

    // Update last_used_at
    await supabase
      .from('api_keys')
      .update({ last_used_at: new Date().toISOString() })
      .eq('org_id', orgId)
      .eq('provider', provider)
      .eq('is_active', true);

    return decryptApiKey(data.encrypted_key, orgId);
  } catch (error) {
    console.error('Error retrieving API key:', error);
    return null;
  }
}
