/**
 * AEO Assessments Dashboard Page
 * Feature 1: Week 1-2 - AEO Readiness Score
 * Feature 2: Week 3 - Competitive Benchmarking
 *
 * Displays:
 * - AEO Readiness Score for the current organization
 * - Competitive benchmark vs. defined competitors
 */

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AEOScoreCard, CompetitiveBenchmarkCard } from '@/components/dashboard/assessments';
import { calculateAEOScoreBreakdown } from '@/lib/services/aeo-score-service';
import { calculateCompetitiveBenchmarkBreakdown } from '@/lib/services/competitive-analysis-service';

export const metadata = {
  title: 'AEO Assessment | AIQ',
  description: 'View your Answer Engine Optimization readiness score and competitive benchmark',
};

export default async function AssessmentsPage() {
  const supabase = await createClient();

  // 1. Get current user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  // 2. Get user's organization
  const { data: teamMember, error: teamError } = await supabase
    .from('team_members')
    .select('organization_id')
    .eq('user_id', user.id)
    .single();

  if (teamError || !teamMember) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h2 className="text-heading-lg mb-2">No Organization Found</h2>
          <p className="text-body-md text-muted-foreground">
            You must be part of an organization to view assessments.
          </p>
        </div>
      </div>
    );
  }

  // 3. Get organization details (domain and competitors)
  const { data: organization, error: orgError } = await supabase
    .from('organizations')
    .select('your_domain')
    .eq('id', teamMember.organization_id)
    .single();

  if (orgError || !organization) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h2 className="text-heading-lg mb-2">Organization Not Found</h2>
          <p className="text-body-md text-muted-foreground">
            Unable to load organization details.
          </p>
        </div>
      </div>
    );
  }

  // 4. Get competitor domains from competitor_relationships table
  const { data: competitors } = await supabase
    .from('competitor_relationships')
    .select('competitor_domain')
    .eq('primary_domain', organization.your_domain)
    .eq('is_active', true);

  const competitorDomains = competitors?.map((c) => c.competitor_domain) || [];

  // 5. Calculate AEO score
  let scoreBreakdown;
  let scoreError;

  try {
    scoreBreakdown = await calculateAEOScoreBreakdown({
      organizationId: teamMember.organization_id,
    });
  } catch (err) {
    scoreError = err instanceof Error ? err.message : 'Failed to calculate score';
    console.error('[Assessments Page] Error calculating score:', err);
  }

  // 6. Calculate competitive benchmark (if organization has domain and competitors)
  let benchmarkBreakdown;
  let benchmarkError;

  if (organization.your_domain && competitorDomains.length > 0 && scoreBreakdown) {
    try {
      benchmarkBreakdown = await calculateCompetitiveBenchmarkBreakdown({
        organizationId: teamMember.organization_id,
        organizationDomain: organization.your_domain,
        competitorDomains,
      });
    } catch (err) {
      benchmarkError = err instanceof Error ? err.message : 'Failed to calculate benchmark';
      console.error('[Assessments Page] Error calculating benchmark:', err);
    }
  }

  return (
    <div className="container mx-auto py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-display-lg mb-4">AEO Assessment</h1>
        <p className="text-body-lg text-muted-foreground">
          Your Answer Engine Optimization readiness score measures how well your brand appears in
          AI-generated answers across multiple LLM platforms.
        </p>
      </div>

      {/* Error State */}
      {scoreError && !scoreBreakdown && (
        <div className="rounded-lg border border-semantic-error/30 bg-semantic-error/10 p-6">
          <h3 className="text-heading-md mb-2 text-semantic-error">Unable to Calculate Score</h3>
          <p className="text-body-md text-semantic-error/80">{scoreError}</p>
          {scoreError.includes('Minimum') && (
            <p className="mt-4 text-body-sm text-muted-foreground">
              Run at least 5 completed queries to generate your AEO Readiness Score.
            </p>
          )}
        </div>
      )}

      {/* Score Display */}
      {scoreBreakdown && (
        <div className="space-y-8">
          <AEOScoreCard scoreBreakdown={scoreBreakdown} />

          {/* Competitive Benchmark */}
          {benchmarkBreakdown ? (
            <CompetitiveBenchmarkCard benchmark={benchmarkBreakdown.benchmark} index={1} />
          ) : (
            <div className="rounded-lg border border-border bg-card p-6">
              <h3 className="text-heading-md mb-2">Competitive Benchmark</h3>
              {benchmarkError ? (
                <p className="text-body-md text-semantic-error">{benchmarkError}</p>
              ) : !organization.your_domain ? (
                <p className="text-body-md text-muted-foreground">
                  Add your organization&apos;s domain in Settings to enable competitive benchmarking.
                </p>
              ) : competitorDomains.length === 0 ? (
                <p className="text-body-md text-muted-foreground">
                  Add competitor domains to see how you rank against the competition.
                </p>
              ) : null}
            </div>
          )}
        </div>
      )}

      {/* Informational Section */}
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-heading-sm mb-3">How It&apos;s Calculated</h3>
          <div className="space-y-2 text-body-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">Visibility (30%):</strong> How often your brand
              appears in AI answers
            </p>
            <p>
              <strong className="text-foreground">Content Readiness (25%):</strong> Quality of your
              structured content <span className="text-semantic-warning">(Coming Week 5-7)</span>
            </p>
            <p>
              <strong className="text-foreground">Data Quality (25%):</strong> Diversity and
              accuracy of citations
            </p>
            <p>
              <strong className="text-foreground">AI Optimization (20%):</strong> Semantic markup
              and FAQ coverage <span className="text-semantic-warning">(Coming Week 5-7)</span>
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-heading-sm mb-3">Score Ranges</h3>
          <div className="space-y-2 text-body-sm">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-semantic-success" />
              <span className="text-foreground">76-100: Excellent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-brand-400" />
              <span className="text-foreground">51-75: Good</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-semantic-warning" />
              <span className="text-foreground">26-50: Needs Improvement</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-semantic-error" />
              <span className="text-foreground">0-25: Critical</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
