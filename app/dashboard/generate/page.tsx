/**
 * Query Generation Page
 * AI-powered generation of realistic consumer queries
 */

'use client';

import { QueryGeneratorForm } from '@/components/dashboard/generate/QueryGeneratorForm';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';

// Note: Metadata must be handled via layout.tsx or head.tsx for client components
export default function GenerateQueriesPage() {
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

      {/* Page Content */}
      <QueryGeneratorForm />
    </div>
  );
}
