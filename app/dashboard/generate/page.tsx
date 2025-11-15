/**
 * Query Generation Page
 * AI-powered generation of realistic consumer queries
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { QueryGeneratorForm } from '@/components/dashboard/generate/QueryGeneratorForm';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';

export const metadata = {
  title: 'Generate Queries | AIQ',
  description: 'AI-powered generation of realistic consumer queries for testing',
};

export default async function GenerateQueriesPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Generate Queries</h1>
        <p className="text-white/70 mt-2">
          Use AI to generate realistic consumer queries for systematic LLM testing
        </p>
      </div>

      {/* Page Content - Direct import like execute page */}
      <QueryGeneratorForm />
    </div>
  );
}
