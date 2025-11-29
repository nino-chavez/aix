/**
 * Encryption utilities for Google Search Console OAuth tokens
 * Uses same AES-256-GCM encryption pattern as API keys
 */

import crypto from 'crypto';

const ENCRYPTION_ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * Get encryption key for organization
 * Uses same pattern as API key encryption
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
 * Encrypt an OAuth token
 * @param token - Plaintext token to encrypt
 * @param orgId - Organization ID for key derivation
 * @returns Encrypted token as hex string
 */
export function encryptToken(token: string, orgId: string): string {
  const key = getEncryptionKey(orgId);
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

  let encrypted = cipher.update(token, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // Combine iv + authTag + encrypted as hex string
  const encryptedToken = iv.toString('hex') + authTag.toString('hex') + encrypted;

  return encryptedToken;
}

/**
 * Decrypt an OAuth token
 * @param encryptedToken - Encrypted token as hex string
 * @param orgId - Organization ID for key derivation
 * @returns Plaintext token
 */
export function decryptToken(encryptedToken: string, orgId: string): string {
  const key = getEncryptionKey(orgId);

  // Extract iv, authTag, and encrypted data
  const iv = Buffer.from(encryptedToken.slice(0, IV_LENGTH * 2), 'hex');
  const authTag = Buffer.from(
    encryptedToken.slice(IV_LENGTH * 2, (IV_LENGTH + AUTH_TAG_LENGTH) * 2),
    'hex'
  );
  const encrypted = encryptedToken.slice((IV_LENGTH + AUTH_TAG_LENGTH) * 2);

  const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

