'use client'

import { DollarSign, TrendingUp, Zap } from 'lucide-react'

export function ElevatorPitchSlide() {
  return (
    <div className="max-w-6xl w-full space-y-8 animate-fadeIn">
      {/* The Ask - Lead with the decision */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border-2 border-brand-500/30 rounded-2xl p-8 space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/20 border border-brand-500/30">
          <DollarSign className="h-5 w-5 text-brand-500" />
          <span className="text-body-md text-brand-500 font-semibold">The Ask</span>
        </div>
        <h1 className="text-display-lg text-text-primary">
          Approve $153k to unlock $647k-$2.41M Year 1 net profit stream
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted">Total Investment</div>
            <div className="text-metric-xl font-mono text-text-primary">$153,188</div>
            <div className="text-body-xs text-text-secondary">Audit + Platform + APIs + enablement</div>
          </div>
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted">Break Even</div>
            <div className="text-metric-xl font-mono text-semantic-warning-light">Month 6-7</div>
            <div className="text-body-xs text-text-secondary">1 engagement at $500k</div>
          </div>
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted">Year 1 ROI</div>
            <div className="text-metric-xl font-mono text-semantic-success-light">4.2x-15.7x</div>
            <div className="text-body-xs text-text-secondary">Base case: 10.0x</div>
          </div>
        </div>
      </div>

      {/* 60-Second Pitch */}
      <div className="space-y-6">
        <div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-bg-secondary border border-border mb-4">
            <Zap className="h-4 w-4 text-brand-500" />
            <span className="text-body-sm text-text-secondary font-medium">The 60-Second Pitch</span>
          </div>
          <div className="space-y-4 text-body-lg text-text-secondary leading-relaxed">
            <p>
              AI search has fundamentally changed how customers discover brands. <span className="text-text-primary font-semibold">5.14 billion monthly visits to ChatGPT</span> (182% YoY growth), with 85 million daily searches capturing 1% of Google's market.
            </p>
            <p>
              <span className="text-semantic-warning-light font-semibold">The problem?</span> Enterprise clients pay Profound <span className="text-text-primary font-semibold">$499/month</span> (48% above market average) to track their AI visibility, then hire 3+ agencies <span className="text-text-primary font-semibold">($225-325k total)</span> to actually <em>do something</em> with that data.
            </p>
            <p>
              <span className="text-brand-500 font-semibold">The Accenture Song solution:</span> AIQ enables us to offer complete end-to-end AEO services worth <span className="text-semantic-success-light font-semibold">$475k-$1.45M per engagement</span> by transforming how we assess, sell, and deliver AI optimization.
            </p>
          </div>
        </div>
      </div>

      {/* Key Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Market Opportunity */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-body-sm text-text-muted">Market Growth</div>
          </div>
          <div className="text-metric-2xl text-text-primary">+182%</div>
          <div className="text-body-md text-text-secondary">
            ChatGPT traffic YoY
          </div>
          <div className="text-body-sm text-text-muted">
            5.14B monthly visits (April 2025)
          </div>
        </div>

        {/* Investment */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-semantic-warning-light/10 flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-semantic-warning-light" />
            </div>
            <div className="text-body-sm text-text-muted">Investment</div>
          </div>
          <div className="text-metric-2xl text-text-primary">$153k</div>
          <div className="text-body-md text-text-secondary">
            Phase 0 audit + 16-week platform
          </div>
          <div className="text-body-sm text-text-muted">
            $45k audit + $68k team + $40k APIs/enablement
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
          <div className="text-metric-2xl text-semantic-success-light">10.0x</div>
          <div className="text-body-md text-text-primary">
            Base case return
          </div>
          <div className="text-body-sm text-text-muted">
            Conservative: 4.2x | Aggressive: 15.7x
          </div>
        </div>
      </div>

      {/* CTA Footer */}
      <div className="pt-4 border-t border-border flex items-center justify-between">
        <div className="text-body-sm text-text-muted">
          11 slides • 5 minutes • Research-validated financials
        </div>
        <div className="text-body-sm text-text-secondary">
          Press → to continue
        </div>
      </div>
    </div>
  )
}
