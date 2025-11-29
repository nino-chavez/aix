/**
 * Public Shared Query View Page
 * Displays query results via shareable link without authentication
 * P0-006: Share Query Results via Link
 */

import { notFound } from 'next/navigation';
import { SharedQueryView } from '@/components/shared/SharedQueryView';
import { getSharedQuery } from '@/app/actions/sharing';

interface PageProps {
  params: Promise<{
    token: string;
  }>;
  searchParams: Promise<{
    password?: string;
  }>;
}

export default async function SharedQueryPage({ params, searchParams }: PageProps) {
  const { token } = await params;
  const { password } = await searchParams;

  // Fetch shared query data
  const result = await getSharedQuery(token, password);

  // Handle errors
  if (!result.success) {
    if (result.requiresPassword && !password) {
      // Redirect to password entry page
      return <PasswordEntryView token={token} />;
    }

    if (result.requiresPassword && password) {
      // Invalid password
      return <PasswordEntryView token={token} error="Invalid password" />;
    }

    // Other errors (expired, revoked, not found)
    return <ErrorView message={result.error || 'Share link not found'} />;
  }

  if (!result.data) {
    return notFound();
  }

  return <SharedQueryView data={result.data} />;
}

/**
 * Password entry component for password-protected links
 */
function PasswordEntryView({ token: _token, error }: { token: string; error?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md">
        <div className="bg-card rounded-lg shadow-lg p-6 space-y-4">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold">Password Required</h1>
            <p className="text-sm text-muted-foreground">
              This shared query is password protected. Please enter the password to view it.
            </p>
          </div>

          <form method="GET" className="space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2">
                Password
              </label>
              <input
                type="password"
                id="password"
                name="password"
                autoFocus
                className="w-full px-3 py-2 border border-input rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter password"
                required
              />
              {error && (
                <p className="mt-2 text-sm text-destructive">{error}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 font-medium"
            >
              Access Query
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/**
 * Error view for expired/revoked/not found links
 */
function ErrorView({ message }: { message: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-md">
        <div className="bg-card rounded-lg shadow-lg p-6 space-y-4 text-center">
          <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <svg
              className="w-6 h-6 text-destructive"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p className="text-muted-foreground">{message}</p>
          </div>

          <div className="pt-4">
            <p className="text-sm text-muted-foreground">
              If you believe this is an error, please contact the person who shared this link
              with you.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export const metadata = {
  title: 'Shared Query - AIX',
  description: 'View shared query results',
};
