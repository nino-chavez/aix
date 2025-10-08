/**
 * Sentry Server Configuration
 * Tracks errors on the server
 */

import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: 1.0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  // Environment
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || 'development',

  // Release tracking
  release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,

  // Only enable in production
  enabled: process.env.NODE_ENV === 'production',

  // Before send hook to filter out sensitive data
  beforeSend(event) {
    // Remove sensitive environment variables
    if (event.server_name) {
      delete event.server_name;
    }

    // Remove sensitive data from context
    if (event.contexts?.runtime?.env) {
      const env = event.contexts.runtime.env as Record<string, unknown>;
      delete env.SUPABASE_SERVICE_ROLE_KEY;
      delete env.DATABASE_URL;
      delete env.JWT_SECRET;
    }

    return event;
  },
});
