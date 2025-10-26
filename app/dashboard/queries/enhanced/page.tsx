/**
 * Enhanced Query Generation Page (Feature 3)
 * Semantic-first query generation with cross-stage variation
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { EnhancedQueryGenerationContent } from '@/components/dashboard/queries/EnhancedQueryGenerationContent';

export const metadata = {
  title: 'Enhanced Query Generation | AIQ',
  description: 'Semantic-first query generation with AI-powered expansion and cross-stage variation',
};

export default async function EnhancedQueryGenerationPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-heading-xl font-bold tracking-tight text-foreground">
          Enhanced Query Generation
        </h1>
        <p className="mt-2 text-body-base text-muted-foreground">
          Generate high-quality, semantically diverse queries using LLM-powered expansion and
          cross-stage variation
        </p>
        <div className="mt-4 flex items-center gap-4">
          <div className="rounded-md bg-brand-500/10 px-3 py-1 text-body-sm text-brand-400">
            ✨ Feature 3: Week 4-6
          </div>
          <div className="rounded-md bg-semantic-success/10 px-3 py-1 text-body-sm text-semantic-success">
            9/10 Quality vs 6/10 Template-only
          </div>
        </div>
      </div>

      {/* Page Content */}
      <EnhancedQueryGenerationContent />
    </div>
  );
}
