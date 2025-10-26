/**
 * Content Gap Analysis Page (Feature 4)
 * Identify high-value content opportunities through competitive analysis
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { ContentGapAnalysisPageContent } from '@/components/dashboard/content-gaps/ContentGapAnalysisPageContent';

export const metadata = {
  title: 'Content Gap Analysis | AIQ',
  description: 'Identify content opportunities by analyzing organization vs competitor coverage',
};

export default async function ContentGapAnalysisPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-heading-xl font-bold tracking-tight text-foreground">
          Content Gap Analysis
        </h1>
        <p className="mt-2 text-body-base text-muted-foreground">
          Discover high-value content opportunities by comparing your organization's coverage
          against competitors across AI-generated answers
        </p>
        <div className="mt-4 flex items-center gap-4">
          <div className="rounded-md bg-brand-500/10 px-3 py-1 text-body-sm text-brand-400">
            🎯 Feature 4: Week 6-7
          </div>
          <div className="rounded-md bg-semantic-success/10 px-3 py-1 text-body-sm text-semantic-success">
            $50k-$300k Service Revenue Opportunities
          </div>
        </div>
      </div>

      {/* Page Content */}
      <ContentGapAnalysisPageContent />
    </div>
  );
}
