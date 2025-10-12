/**
 * pg-boss Client for Job Queue
 *
 * Singleton instance for enqueueing jobs from Next.js API
 */

import PgBoss from 'pg-boss';

let bossInstance: PgBoss | null = null;

/**
 * Get or create pg-boss instance
 */
export async function getBoss(): Promise<PgBoss> {
  if (!bossInstance) {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error('DATABASE_URL environment variable is required for job queue');
    }

    bossInstance = new PgBoss({
      connectionString: databaseUrl,
      schema: 'pgboss',
      max: 5, // Smaller pool for API usage
      noSupervisor: true, // Don't run migrations - the worker manages the schema
      noScheduling: true, // Don't run scheduling - the worker handles that
    });

    await bossInstance.start();
    console.log('pg-boss client started');
  }

  return bossInstance;
}

/**
 * Gracefully stop pg-boss instance
 */
export async function stopBoss(): Promise<void> {
  if (bossInstance) {
    await bossInstance.stop();
    bossInstance = null;
    console.log('pg-boss client stopped');
  }
}

// Cleanup on process exit
process.on('beforeExit', async () => {
  await stopBoss();
});
