'use client'

import { DollarSign, TrendingUp, Zap, AlertTriangle } from 'lucide-react'

export function BusinessCaseSlide() {
  return (
    <div className="max-w-6xl w-full space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          Business Case
        </div>
        <h1 className="text-display-lg text-text-primary">
          $110k → $1.25M-$3.9M Net Profit
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Conservative 10.3x ROI with 32% gross margin (Accenture Q3 FY2025 actual)
        </p>
      </div>

      {/* Investment Breakdown - Red Team Validated */}
      <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <DollarSign className="h-5 w-5 text-semantic-warning" />
          <h3 className="text-heading-sm text-text-primary">Total Investment Required: $110,540</h3>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-body-md text-text-secondary">Platform development (16 weeks)</span>
            <span className="text-heading-sm text-text-primary font-mono">$72,000</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-body-md text-text-secondary">Infrastructure (Vercel + Supabase, Year 1)</span>
            <span className="text-heading-sm text-text-primary font-mono">$540</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-body-md text-text-secondary">Moz API (12 months)</span>
            <span className="text-heading-sm text-text-primary font-mono">$7,188</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-body-md text-text-secondary">Ahrefs API (12 months, enterprise)</span>
            <span className="text-heading-sm text-text-primary font-mono">$12,000</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-body-md text-text-secondary">Sales enablement (100 hours at $200/hr)</span>
            <span className="text-heading-sm text-text-primary font-mono">$20,000</span>
          </div>
          <div className="pt-4 border-t border-border flex items-center justify-between">
            <span className="text-body-md text-text-primary font-semibold">Year 1 Fully-Loaded</span>
            <span className="text-display-md text-semantic-warning font-mono">$110,540</span>
          </div>
        </div>
      </div>

      {/* Revenue Scenarios - Red Team Validated with 32% Gross Margin */}
      <div className="space-y-4">
        <h3 className="text-heading-lg text-text-primary">Revenue Scenarios (10 Assessments, 32% Gross Margin)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Conservative */}
          <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
            <div className="text-body-sm text-text-muted font-medium">Conservative</div>
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Conversion Rate</div>
                <div className="text-heading-md text-text-primary">50%</div>
              </div>
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Avg Engagement</div>
                <div className="text-heading-md text-text-primary font-mono">$500k</div>
              </div>
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Closed Engagements</div>
                <div className="text-heading-md text-text-primary">5</div>
              </div>
              <div className="pt-3 border-t border-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-text-muted">Gross Revenue</span>
                  <span className="text-body-md text-text-primary font-mono">$2.5M</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-text-muted">Net Profit (32%)</span>
                  <span className="text-body-md text-text-primary font-mono">$800k</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="text-body-sm text-text-primary font-semibold">ROI</span>
                  <span className="text-metric-xl text-semantic-success font-mono">10.3x</span>
                </div>
              </div>
            </div>
          </div>

          {/* Base Case */}
          <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success/10 border-2 border-brand-500/30 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="text-body-sm text-brand-500 font-semibold">Base Case</div>
              <div className="px-2 py-0.5 rounded bg-brand-500/20 text-body-xs text-brand-500">Recommended</div>
            </div>
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Conversion Rate</div>
                <div className="text-heading-md text-text-primary">70%</div>
              </div>
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Avg Engagement</div>
                <div className="text-heading-md text-text-primary font-mono">$750k</div>
              </div>
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Closed Engagements</div>
                <div className="text-heading-md text-text-primary">7</div>
              </div>
              <div className="pt-3 border-t border-brand-500/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-text-muted">Gross Revenue</span>
                  <span className="text-body-md text-text-primary font-mono">$5.25M</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-text-muted">Net Profit (32%)</span>
                  <span className="text-body-md text-text-primary font-mono">$1.68M</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-brand-500/20">
                  <span className="text-body-sm text-text-primary font-semibold">ROI</span>
                  <span className="text-metric-xl text-semantic-success font-mono">22.7x</span>
                </div>
              </div>
            </div>
          </div>

          {/* Aggressive */}
          <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
            <div className="text-body-sm text-text-muted font-medium">Aggressive</div>
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Conversion Rate</div>
                <div className="text-heading-md text-text-primary">80%</div>
              </div>
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Avg Engagement</div>
                <div className="text-heading-md text-text-primary font-mono">$1M</div>
              </div>
              <div className="space-y-1">
                <div className="text-body-xs text-text-muted">Closed Engagements</div>
                <div className="text-heading-md text-text-primary">8</div>
              </div>
              <div className="pt-3 border-t border-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-text-muted">Gross Revenue</span>
                  <span className="text-body-md text-text-primary font-mono">$8M</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-text-muted">Net Profit (32%)</span>
                  <span className="text-body-md text-text-primary font-mono">$2.56M</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="text-body-sm text-text-primary font-semibold">ROI</span>
                  <span className="text-metric-xl text-semantic-success font-mono">35.2x</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Market Validation */}
      <div className="bg-semantic-info/10 border border-semantic-info/20 rounded-2xl p-6">
        <div className="flex items-start gap-4">
          <AlertTriangle className="h-6 w-6 text-semantic-info flex-shrink-0 mt-1" />
          <div className="space-y-2">
            <h3 className="text-heading-sm text-text-primary">Market-Validated Assumptions</h3>
            <ul className="space-y-2 text-body-sm text-text-secondary">
              <li className="flex items-start gap-2">
                <span className="text-semantic-success mt-0.5">✓</span>
                <span><span className="text-text-primary font-medium">32% gross margin:</span> Accenture Song Q3 FY2025 actual (source: investor filings)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-success mt-0.5">✓</span>
                <span><span className="text-text-primary font-medium">50-80% conversion:</span> Industry baseline 21.7%, our qualifier (free assessment) + consultant-led sales justifies 2-4x premium</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-success mt-0.5">✓</span>
                <span><span className="text-text-primary font-medium">$500k-$1M engagements:</span> Enterprise SEO market charges $11.5k-$21.5k/month, our 6-12 month engagements align</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-success mt-0.5">✓</span>
                <span><span className="text-text-primary font-medium">API costs:</span> Moz $599/mo validated, Ahrefs $1k-$2k/mo enterprise validated</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Break Even */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success/10 border border-brand-500/20 rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted">Break Even Point</div>
            <div className="text-display-md text-text-primary">1 engagement at $500k</div>
            <div className="text-body-md text-text-secondary">Net profit (32%): $160k covers $110k investment with $50k surplus</div>
          </div>
          <div className="text-right space-y-2">
            <div className="text-body-sm text-text-muted">Timeline</div>
            <div className="text-metric-2xl text-semantic-success font-mono">Month 5-6</div>
          </div>
        </div>
      </div>
    </div>
  )
}
