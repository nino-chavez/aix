#!/usr/bin/env tsx
/**
 * Extract API Keys from Database
 *
 * Fetches and decrypts organization API keys from the database
 * Outputs them in .env.local format for local testing
 *
 * Usage: npx tsx scripts/extract-api-keys.ts [org-id]
 */

import { config } from 'dotenv';
import { resolve } from 'path';
import pg from 'pg';
import crypto from 'crypto';

const { Client } = pg;

config({ path: resolve(__dirname, '../.env.local') });

const DATABASE_URL = process.env.DIRECT_URL || process.env.DATABASE_URL!;
const ENCRYPTION_SECRET = process.env.API_KEY_ENCRYPTION_SECRET;

const ENCRYPTION_ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

// Provider mapping
const PROVIDER_MAP: Record<string, string> = {
  'anthropic': 'ANTHROPIC_API_KEY',
  'openai': 'OPENAI_API_KEY',
  'google': 'GOOGLE_AI_API_KEY',
  'perplexity': 'PERPLEXITY_API_KEY',
};

function getEncryptionKey(orgId: string): Buffer {
  if (!ENCRYPTION_SECRET) {
    throw new Error('API_KEY_ENCRYPTION_SECRET not set in environment');
  }

  return crypto.pbkdf2Sync(
    ENCRYPTION_SECRET,
    orgId,
    100000,
    32,
    'sha256'
  );
}

function decryptApiKey(ciphertext: string, orgId: string): string {
  const key = getEncryptionKey(orgId);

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

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║   Extract API Keys from Database                            ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log('');

  const orgId = process.argv[2];

  const client = new Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log('✅ Connected to database\n');

    let query = `
      SELECT
        ak.org_id,
        ak.provider,
        ak.encrypted_key,
        o.name as org_name
      FROM api_keys ak
      JOIN organizations o ON ak.org_id = o.id
      WHERE ak.is_active = true
    `;

    const params: any[] = [];

    if (orgId) {
      query += ` AND ak.org_id = $1`;
      params.push(orgId);
    }

    query += ` ORDER BY o.name, ak.provider`;

    const { rows } = await client.query(query, params);

    if (rows.length === 0) {
      console.log('⚠️  No API keys found in database');

      if (!orgId) {
        console.log('\nTip: Specify an organization ID:');
        console.log('  npx tsx scripts/extract-api-keys.ts <org-id>');

        // Show available organizations
        const orgsResult = await client.query('SELECT id, name FROM organizations ORDER BY name');
        if (orgsResult.rows.length > 0) {
          console.log('\nAvailable organizations:');
          orgsResult.rows.forEach(org => {
            console.log(`  ${org.id} - ${org.name}`);
          });
        }
      }
      process.exit(1);
    }

    const keysByOrg = new Map<string, Map<string, string>>();

    console.log('🔓 Decrypting API keys...\n');

    for (const row of rows) {
      try {
        const decrypted = decryptApiKey(row.encrypted_key, row.org_id);
        const envKey = PROVIDER_MAP[row.provider];

        if (!envKey) {
          console.warn(`⚠️  Unknown provider: ${row.provider}`);
          continue;
        }

        if (!keysByOrg.has(row.org_id)) {
          keysByOrg.set(row.org_id, new Map());
        }

        keysByOrg.get(row.org_id)!.set(envKey, decrypted);
      } catch (error) {
        console.error(`❌ Failed to decrypt ${row.provider} key for ${row.org_name}`);
      }
    }

    // Output results
    if (keysByOrg.size === 0) {
      console.log('❌ No keys could be decrypted');
      process.exit(1);
    }

    console.log('📋 Add these to your .env.local file:\n');
    console.log('# ============================================================');
    console.log('# LLM Provider API Keys (for local testing)');
    console.log('# ============================================================\n');

    for (const [orgIdKey, keys] of keysByOrg.entries()) {
      const orgRow = rows.find(r => r.org_id === orgIdKey);
      console.log(`# Organization: ${orgRow?.org_name} (${orgIdKey})`);

      for (const [envKey, value] of keys.entries()) {
        console.log(`${envKey}=${value}`);
      }

      console.log('');
    }

    console.log('✅ Extraction complete!\n');
    console.log('Next steps:');
    console.log('1. Copy the keys above to .env.local');
    console.log('2. Run test script: npx tsx scripts/test-all-providers.ts');
    console.log('3. Remove keys from .env.local after testing (they\'re in the database)\n');

  } catch (error: any) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
