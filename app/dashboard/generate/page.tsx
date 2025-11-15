/**
 * Query Generation Page
 * AI-powered generation of realistic consumer queries
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import dynamicImport from 'next/dynamic';

// Dynamically import ALL client components to avoid initialization order issues
// This prevents "Cannot access before initialization" errors in production builds
// Fixed: Changed from incorrect 'nextDynamic' to 'dynamicImport' to avoid naming conflict
// Also dynamically importing BrandContextIndicator to prevent Server/Client Component conflicts
const GeneratePageContent = dynamicImport(
  () => import('@/components/dashboard/generate/GeneratePageContent'),
  { 
    ssr: true,
    loading: () => (
      <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 backdrop-blur-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-white/10 rounded w-3/4"></div>
          <div className="h-4 bg-white/10 rounded w-1/2"></div>
        </div>
      </div>
    )
  }
);

const BrandContextIndicator = dynamicImport(
  () => import('@/components/navigation/BrandContextIndicator').then(mod => ({ default: mod.BrandContextIndicator })),
  {
    ssr: true,
  }
);

export const metadata = {
  title: 'Generate Queries | AIQ',
  description: 'AI-powered generation of realistic consumer queries for testing',
};

export default async function GenerateQueriesPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Brand Context Indicator - Dynamically imported to avoid initialization order issues */}
      <BrandContextIndicator showDismiss />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Generate Queries</h1>
        <p className="text-white/70 mt-2">
          Use AI to generate realistic consumer queries for systematic LLM testing
        </p>
      </div>

      {/* Page Content */}
      <Suspense fallback={
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 backdrop-blur-sm">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-white/10 rounded w-3/4"></div>
            <div className="h-4 bg-white/10 rounded w-1/2"></div>
          </div>
        </div>
      }>
        <GeneratePageContent />
      </Suspense>
    </div>
  );
}
