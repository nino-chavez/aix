'use client'

import { Target, Award, TrendingUp, CheckCircle2 } from 'lucide-react'

export function SecretWeaponSlide() {
  return (
    <div className="max-w-6xl w-full space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          The Secret Weapon
        </div>
        <h1 className="text-display-lg text-text-primary">
          AEO Readiness Score
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Lighthouse-inspired diagnostic that turns client anxiety into $475k-$1.45M service opportunities
        </p>
      </div>

      {/* Score Example */}
      <div className="bg-gradient-to-br from-semantic-warning-dark/20 to-semantic-error-dark/20 border-2 border-semantic-warning-light/40 rounded-2xl p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted">Overall AEO Readiness Score</div>
            <div className="flex items-center gap-4">
              <div className="text-metric-2xl font-mono text-semantic-warning-light">42/100</div>
              <div className="px-4 py-2 bg-semantic-warning-light/10 border border-semantic-warning-light/30 rounded-lg">
                <span className="text-body-md text-semantic-warning-light font-semibold">Needs Improvement</span>
              </div>
            </div>
          </div>
          <div className="text-right space-y-2">
            <div className="text-body-sm text-text-muted">Competitive Position</div>
            <div className="px-4 py-2 bg-semantic-error-light/10 border border-semantic-error-light/30 rounded-lg">
              <span className="text-heading-md text-semantic-error-light font-mono">#8 of 10</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-bg-secondary/50 border border-semantic-error-light/20 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-primary">Visibility Score</span>
              <span className="text-metric-lg font-mono text-semantic-error-light">28/100</span>
            </div>
            <div className="text-body-sm text-text-secondary">Weight: 30% • Critical: #7 of 10 brands</div>
          </div>

          <div className="bg-bg-secondary/50 border border-semantic-warning-light/20 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-primary">Content Readiness</span>
              <span className="text-metric-lg font-mono text-semantic-warning-light">51/100</span>
            </div>
            <div className="text-body-sm text-text-secondary">Weight: 25% • Missing 18 high-value queries</div>
          </div>

          <div className="bg-bg-secondary/50 border border-semantic-error-light/20 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-primary">Data Quality</span>
              <span className="text-metric-lg font-mono text-semantic-error-light">38/100</span>
            </div>
            <div className="text-body-sm text-text-secondary">Weight: 25% • Low domain authority (DR 32)</div>
          </div>

          <div className="bg-bg-secondary/50 border border-semantic-warning-light/20 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-primary">AI Optimization</span>
              <span className="text-metric-lg font-mono text-semantic-warning-light">52/100</span>
            </div>
            <div className="text-body-sm text-text-secondary">Weight: 20% • No semantic markup</div>
          </div>
        </div>
      </div>

      {/* Score-to-Service Mapping */}
      <div className="space-y-4">
        <h3 className="text-heading-lg text-text-primary flex items-center gap-3">
          <Target className="h-6 w-6 text-brand-500" />
          Each Low Score = Service Opportunity
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-bg-secondary border-l-4 border-l-semantic-error-light rounded-r-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-primary font-semibold">Visibility Score (28/100)</span>
              <span className="text-heading-sm text-semantic-success-light font-mono">$50-150k</span>
            </div>
            <div className="text-body-sm text-text-secondary">Content strategy + topic authority building</div>
          </div>

          <div className="bg-bg-secondary border-l-4 border-l-semantic-warning-light rounded-r-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-primary font-semibold">Content Readiness (51/100)</span>
              <span className="text-heading-sm text-semantic-success-light font-mono">$75-200k</span>
            </div>
            <div className="text-body-sm text-text-secondary">Technical SEO + structured data implementation</div>
          </div>

          <div className="bg-bg-secondary border-l-4 border-l-semantic-error-light rounded-r-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-primary font-semibold">Data Quality (38/100)</span>
              <span className="text-heading-sm text-semantic-success-light font-mono">$100-300k</span>
            </div>
            <div className="text-body-sm text-text-secondary">Data enrichment + knowledge base deployment</div>
          </div>

          <div className="bg-bg-secondary border-l-4 border-l-semantic-warning-light rounded-r-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-primary font-semibold">AI Optimization (52/100)</span>
              <span className="text-heading-sm text-semantic-success-light font-mono">$150-500k</span>
            </div>
            <div className="text-body-sm text-text-secondary">Ongoing optimization retainer (6-12 months)</div>
          </div>
        </div>
      </div>

      {/* Total Opportunity */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border-2 border-semantic-success-light/30 rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Award className="h-8 w-8 text-semantic-success-light" />
            <div>
              <div className="text-body-sm text-text-muted">Total Addressable Engagement Value</div>
              <div className="text-display-lg text-semantic-success-light font-mono">$475k - $1.45M</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-body-sm text-text-muted">Per Client Assessment</div>
            <div className="text-body-md text-text-secondary">From single diagnostic</div>
          </div>
        </div>
      </div>
    </div>
  )
}
