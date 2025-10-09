/**
 * Auth Layout
 * Minimal layout for authentication pages
 */

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-brand-500 to-brand-600 bg-clip-text text-transparent">
            AEO/GEO Analytics
          </h1>
          <p className="text-muted-foreground mt-2">
            Answer Engine Optimization Platform
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}
