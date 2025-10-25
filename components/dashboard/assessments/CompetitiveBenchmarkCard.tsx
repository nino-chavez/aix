/**
 * Competitive Benchmark Card Component
 * Feature 2: Week 3 Implementation
 *
 * Displays competitive analysis with:
 * - Market position (rank, percentile)
 * - Share of voice (mention share, HHI)
 * - Competitor scores comparison
 * - Gap analysis (leader, average, top 3)
 */

'use client';

import { motion } from 'framer-motion';
import type { CompetitiveBenchmark } from '@/types/competitive-benchmark';

export interface CompetitiveBenchmarkCardProps {
  benchmark: CompetitiveBenchmark;
  className?: string;
  index?: number;
}

export function CompetitiveBenchmarkCard({
  benchmark,
  className = '',
  index = 0,
}: CompetitiveBenchmarkCardProps) {
  const { organization, competitors, marketPosition, shareOfVoice, gapAnalysis } = benchmark;

  // Sort competitors by overall score (descending)
  const sortedCompetitors = [...competitors].sort((a, b) => b.overall - a.overall);

  // All brands for ranking visualization
  const allBrands = [
    { domain: organization.domain, score: organization.score.overall, isOrganization: true },
    ...sortedCompetitors.map((c) => ({ domain: c.domain, score: c.overall, isOrganization: false })),
  ].sort((a, b) => b.score - a.score);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className={`rounded-xl border border-border bg-card p-8 shadow-sm ${className}`}
    >
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-heading-xl mb-2">Competitive Benchmark</h2>
        <p className="text-body-md text-muted-foreground">
          Your position in the AI search landscape vs. {competitors.length} competitors
        </p>
      </div>

      {/* Market Position */}
      <div className="mb-8">
        <h3 className="text-heading-lg mb-4">Market Position</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {/* Rank */}
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <div className="text-body-sm text-muted-foreground mb-1">Rank</div>
            <div className="text-metric-md text-foreground">
              #{marketPosition.rank}
              <span className="text-body-md text-muted-foreground ml-1">
                of {marketPosition.totalCompetitors}
              </span>
            </div>
          </div>

          {/* Percentile */}
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <div className="text-body-sm text-muted-foreground mb-1">Percentile</div>
            <div className="text-metric-md text-foreground">{marketPosition.percentile}th</div>
          </div>

          {/* Share of Voice */}
          <div className="rounded-lg border border-border bg-muted/30 p-4">
            <div className="text-body-sm text-muted-foreground mb-1">Share of Voice</div>
            <div className="text-metric-md text-foreground">
              {shareOfVoice.mentionShare.toFixed(1)}%
            </div>
            <div className="text-body-xs text-muted-foreground mt-1">
              {shareOfVoice.organizationCitations} of {shareOfVoice.totalCitations} citations
            </div>
          </div>
        </div>
      </div>

      {/* Gap Analysis */}
      <div className="mb-8">
        <h3 className="text-heading-lg mb-4">Gap Analysis</h3>
        <div className="space-y-3">
          <GapRow
            label="Gap to Leader"
            gap={gapAnalysis.gapToLeader}
            targetScore={gapAnalysis.gapToLeader + organization.score.overall}
            targetLabel={gapAnalysis.leaderDomain}
          />
          <GapRow
            label="Gap to Industry Average"
            gap={gapAnalysis.gapToAverage}
            targetScore={gapAnalysis.industryAverage}
            targetLabel="Average"
          />
          <GapRow
            label="Gap to Top 3 Average"
            gap={gapAnalysis.gapToTop3Average}
            targetScore={gapAnalysis.top3Average}
            targetLabel="Top 3 Avg"
          />
        </div>
      </div>

      {/* Competitive Landscape */}
      <div className="mb-8">
        <h3 className="text-heading-lg mb-4">Competitive Landscape</h3>
        <div className="space-y-3">
          {allBrands.map((brand, idx) => (
            <CompetitorRow
              key={brand.domain}
              domain={brand.domain}
              score={brand.score}
              rank={idx + 1}
              isOrganization={brand.isOrganization}
              maxScore={allBrands[0].score}
            />
          ))}
        </div>
      </div>

      {/* Market Concentration */}
      <div>
        <h3 className="text-heading-lg mb-4">Market Concentration</h3>
        <div className="rounded-lg border border-border bg-muted/30 p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="text-body-md text-foreground">Herfindahl-Hirschman Index (HHI)</div>
            <div className="text-heading-md text-foreground">{shareOfVoice.herfindahlIndex}</div>
          </div>
          <div className="w-full bg-muted rounded-full h-2 mb-2">
            <div
              className="bg-brand-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min((shareOfVoice.herfindahlIndex / 10000) * 100, 100)}%` }}
            />
          </div>
          <div className="text-body-sm text-muted-foreground">
            {getHHIInterpretation(shareOfVoice.herfindahlIndex)}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Gap row component showing distance to target
 */
function GapRow({
  label,
  gap,
  targetScore,
  targetLabel,
}: {
  label: string;
  gap: number;
  targetScore: number;
  targetLabel: string;
}) {
  const isLeader = gap === 0;
  const gapColor = isLeader
    ? 'text-semantic-success'
    : gap < 10
      ? 'text-semantic-warning'
      : 'text-semantic-error';

  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-4">
      <div>
        <div className="text-body-md text-foreground">{label}</div>
        <div className="text-body-sm text-muted-foreground">
          {targetLabel} ({targetScore})
        </div>
      </div>
      <div className={`text-heading-md ${gapColor}`}>
        {isLeader ? 'Leader' : `${gap > 0 ? '+' : ''}${gap} pts`}
      </div>
    </div>
  );
}

/**
 * Competitor row showing rank, domain, and score with bar
 */
function CompetitorRow({
  domain,
  score,
  rank,
  isOrganization,
  maxScore,
}: {
  domain: string;
  score: number;
  rank: number;
  isOrganization: boolean;
  maxScore: number;
}) {
  const barWidth = maxScore > 0 ? (score / maxScore) * 100 : 0;
  const bgClass = isOrganization ? 'bg-brand-500' : 'bg-muted';
  const textClass = isOrganization ? 'text-brand-600 font-semibold' : 'text-foreground';

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-body-sm text-muted-foreground">
            #{rank}
          </div>
          <div>
            <div className={`text-body-md ${textClass}`}>
              {domain}
              {isOrganization && (
                <span className="ml-2 rounded-md bg-brand-100 px-2 py-0.5 text-xs text-brand-700">
                  You
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-heading-md text-foreground">{score}</div>
      </div>
      <div className="w-full bg-muted rounded-full h-2">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${barWidth}%` }}
          transition={{ duration: 0.8, delay: rank * 0.1 }}
          className={`${bgClass} h-2 rounded-full`}
        />
      </div>
    </div>
  );
}

/**
 * Interpret HHI value for user
 */
function getHHIInterpretation(hhi: number): string {
  if (hhi < 1500) {
    return 'Highly competitive market - Citations are distributed across many brands';
  } else if (hhi < 2500) {
    return 'Moderately competitive market - Some brands have stronger presence';
  } else {
    return 'Concentrated market - Few brands dominate AI search results';
  }
}

/**
 * Export component for index file
 */
export default CompetitiveBenchmarkCard;
