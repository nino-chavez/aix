/**
 * pg-boss Client for Job Queue
 *
 * Singleton instance for enqueueing jobs from Next.js API
 */

import PgBoss from 'pg-boss';

let bossInstance: PgBoss | null = null;

/**
 * Get or create pg-boss instance
 * Ensures required queues exist before returning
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
    });

    await bossInstance.start();
    console.log('pg-boss client started');

    // Ensure required queues exist
    // pg-boss creates queues automatically when workers call work(),
    // but in production the web app may try to send before worker starts
    try {
      await bossInstance.createQueue('batch-execution');
      console.log('pg-boss queue "batch-execution" ensured');
    } catch (error) {
      // Queue might already exist (created by worker), that's ok
      // Only log as warning, not error
      console.warn('pg-boss queue creation warning (queue may already exist):', error);
    }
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
