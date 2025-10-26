'use client'

import { ArrowRight, TrendingUp, Target, Zap } from 'lucide-react'

export function ElevatorPitchSlide() {
  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/10 border border-brand-500/20">
          <Zap className="h-4 w-4 text-brand-500" />
          <span className="text-body-sm text-brand-500 font-medium">Strategy Kit</span>
        </div>
        <h1 className="text-display-xl md:text-display-2xl text-text-primary">
          AIQ Platform Investment
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          The complete blueprint for $475k-$1.45M AEO service engagements
        </p>
      </div>

      {/* Key Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Market Opportunity */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-body-sm text-text-muted">Market Opportunity</div>
          </div>
          <div className="text-metric-2xl text-text-primary">1B+</div>
          <div className="text-body-md text-text-secondary">
            Daily ChatGPT queries
          </div>
          <div className="text-body-sm text-text-muted">
            77% of searches end in AI answers
          </div>
        </div>

        {/* Investment */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-semantic-warning-light/10 flex items-center justify-center">
              <Target className="h-5 w-5 text-semantic-warning-light" />
            </div>
            <div className="text-body-sm text-text-muted">Investment Required</div>
          </div>
          <div className="text-metric-2xl text-text-primary">$72k</div>
          <div className="text-body-md text-text-secondary">
            16-week development
          </div>
          <div className="text-body-sm text-text-muted">
            + $45/month infrastructure
          </div>
        </div>

        {/* ROI */}
        <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-semantic-success-light/20 flex items-center justify-center">
              <Zap className="h-5 w-5 text-semantic-success-light" />
            </div>
            <div className="text-body-sm text-text-muted">Expected ROI</div>
          </div>
          <div className="text-metric-2xl text-semantic-success-light">72x</div>
          <div className="text-body-md text-text-primary">
            Return on investment
          </div>
          <div className="text-body-sm text-text-muted">
            Break even at 1 engagement
          </div>
        </div>
      </div>

      {/* The 60-Second Pitch */}
      <div className="bg-bg-secondary border border-border rounded-2xl p-8 space-y-6">
        <h2 className="text-heading-lg text-text-primary">The 60-Second Pitch</h2>
        <div className="space-y-4 text-body-lg text-text-secondary leading-relaxed">
          <p>
            AI search has fundamentally changed how customers discover brands. <span className="text-text-primary font-semibold">1 billion+ daily ChatGPT queries</span>, with 77% of searches ending in AI answers instead of website clicks.
          </p>
          <p>
            <span className="text-semantic-warning-light font-semibold">The problem?</span> Enterprise clients are paying $500/month for Profound AI to track their AI visibility, then still hiring 3+ vendors <span className="text-text-primary font-semibold">($225-325k total)</span> to actually <em>do something</em> with that data.
          </p>
          <p>
            <span className="text-brand-500 font-semibold">The Accenture Song solution:</span> AIQ enables us to offer complete end-to-end AEO services worth <span className="text-semantic-success-light font-semibold">$475k-$1.45M per engagement</span> by transforming how we assess, sell, and deliver AI optimization.
          </p>
        </div>
      </div>

      {/* CTA Footer */}
      <div className="flex items-center justify-between pt-8 border-t border-border">
        <div className="text-body-sm text-text-muted">
          11 slides • 5 minutes • Executive briefing
        </div>
        <div className="flex items-center gap-3">
          <div className="text-body-sm text-text-secondary">
            Press → to continue
          </div>
          <div className="h-8 w-8 rounded-full bg-brand-500/10 flex items-center justify-center">
            <ArrowRight className="h-4 w-4 text-brand-500" />
          </div>
        </div>
      </div>
    </div>
  )
}
