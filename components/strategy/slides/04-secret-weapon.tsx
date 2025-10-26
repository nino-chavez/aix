'use client'

import { Target, Database, Cpu, TrendingUp } from 'lucide-react'

export function SecretWeaponSlide() {
  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          The Secret Weapon
        </div>
        <h1 className="text-display-lg text-text-primary">
          AEO Readiness Score
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          A Lighthouse-inspired diagnostic that turns client anxiety into service opportunities
        </p>
      </div>

      {/* Score Example */}
      <div className="bg-gradient-to-br from-bg-secondary to-bg-tertiary border border-border rounded-2xl p-8 space-y-6">
        {/* Overall Score */}
        <div className="flex items-center justify-between pb-6 border-b border-border">
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted uppercase tracking-wider">Overall AEO Readiness Score</div>
            <div className="flex items-baseline gap-3">
              <span className="text-display-lg text-semantic-warning-light font-mono">42</span>
              <span className="text-heading-lg text-text-muted">/</span>
              <span className="text-heading-lg text-text-muted">100</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-semantic-warning-light/10 border border-semantic-warning-light/20">
              <div className="h-2 w-2 rounded-full bg-semantic-warning-light animate-pulse" />
              <span className="text-body-sm text-semantic-warning-light font-medium">Needs Improvement</span>
            </div>
          </div>
          <div className="h-32 w-32 rounded-full border-8 border-bg-primary relative flex items-center justify-center bg-gradient-to-br from-semantic-warning-light/20 to-semantic-warning-light/5">
            <div className="text-center">
              <div className="text-metric-xl text-semantic-warning-light font-mono">42</div>
              <div className="text-body-xs text-text-muted">Score</div>
            </div>
          </div>
        </div>

        {/* Sub-Scores */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Visibility */}
          <div className="bg-bg-primary rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-semantic-error-light/10 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-semantic-error-light" />
                </div>
                <div>
                  <div className="text-body-sm text-text-secondary">Visibility Score</div>
                  <div className="text-body-xs text-text-muted">30% weight</div>
                </div>
              </div>
              <div className="text-heading-lg text-semantic-error-light font-mono">28</div>
            </div>
            <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
              <div className="h-full bg-semantic-error-light rounded-full" style={{ width: '28%' }} />
            </div>
            <div className="flex items-center justify-between text-body-xs text-text-muted">
              <span>⚠️ Critical</span>
              <span>#7 of 10 brands</span>
            </div>
          </div>

          {/* Content Readiness */}
          <div className="bg-bg-primary rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-semantic-warning-light/10 flex items-center justify-center">
                  <Target className="h-4 w-4 text-semantic-warning-light" />
                </div>
                <div>
                  <div className="text-body-sm text-text-secondary">Content Readiness</div>
                  <div className="text-body-xs text-text-muted">25% weight</div>
                </div>
              </div>
              <div className="text-heading-lg text-semantic-warning-light font-mono">51</div>
            </div>
            <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
              <div className="h-full bg-semantic-warning-light rounded-full" style={{ width: '51%' }} />
            </div>
            <div className="flex items-center justify-between text-body-xs text-text-muted">
              <span>⚠️ Needs Work</span>
              <span>Missing 18 queries</span>
            </div>
          </div>

          {/* Data Quality */}
          <div className="bg-bg-primary rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-semantic-error-light/10 flex items-center justify-center">
                  <Database className="h-4 w-4 text-semantic-error-light" />
                </div>
                <div>
                  <div className="text-body-sm text-text-secondary">Data Quality</div>
                  <div className="text-body-xs text-text-muted">25% weight</div>
                </div>
              </div>
              <div className="text-heading-lg text-semantic-error-light font-mono">38</div>
            </div>
            <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
              <div className="h-full bg-semantic-error-light rounded-full" style={{ width: '38%' }} />
            </div>
            <div className="flex items-center justify-between text-body-xs text-text-muted">
              <span>⚠️ Critical</span>
              <span>Low authority (DR 32)</span>
            </div>
          </div>

          {/* AI Optimization */}
          <div className="bg-bg-primary rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-semantic-warning-light/10 flex items-center justify-center">
                  <Cpu className="h-4 w-4 text-semantic-warning-light" />
                </div>
                <div>
                  <div className="text-body-sm text-text-secondary">AI Optimization</div>
                  <div className="text-body-xs text-text-muted">20% weight</div>
                </div>
              </div>
              <div className="text-heading-lg text-semantic-warning-light font-mono">52</div>
            </div>
            <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
              <div className="h-full bg-semantic-warning-light rounded-full" style={{ width: '52%' }} />
            </div>
            <div className="flex items-center justify-between text-body-xs text-text-muted">
              <span>⚠️ Needs Work</span>
              <span>No semantic markup</span>
            </div>
          </div>
        </div>
      </div>

      {/* Service Opportunity Mapping */}
      <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
        <h3 className="text-heading-sm text-text-primary">Each Low Score = Service Opportunity</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <div className="text-semantic-error-light mt-1">→</div>
            <div>
              <div className="text-body-md text-text-primary">Low Visibility (28/100)</div>
              <div className="text-body-sm text-text-secondary">Content strategy engagement</div>
              <div className="text-body-sm text-semantic-success-light font-mono">$50-150k</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="text-semantic-warning-light mt-1">→</div>
            <div>
              <div className="text-body-md text-text-primary">Missing Structured Data</div>
              <div className="text-body-sm text-text-secondary">Technical SEO implementation</div>
              <div className="text-body-sm text-semantic-success-light font-mono">$75-200k</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="text-semantic-error-light mt-1">→</div>
            <div>
              <div className="text-body-md text-text-primary">Poor Competitive Position (#7)</div>
              <div className="text-body-sm text-text-secondary">Data enrichment engagement</div>
              <div className="text-body-sm text-semantic-success-light font-mono">$100-300k</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="text-semantic-warning-light mt-1">→</div>
            <div>
              <div className="text-body-md text-text-primary">Low Overall Score (42/100)</div>
              <div className="text-body-sm text-text-secondary">Ongoing optimization retainer</div>
              <div className="text-body-sm text-semantic-success-light font-mono">$150-500k/year</div>
            </div>
          </div>
        </div>
        <div className="pt-4 border-t border-border flex items-center justify-between">
          <span className="text-heading-sm text-text-primary">Total Addressable Engagement Value</span>
          <span className="text-heading-lg text-semantic-success-light font-mono">$475k - $1.45M</span>
        </div>
      </div>
    </div>
  )
}
