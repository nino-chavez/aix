'use client'

import { Rocket, Calendar, Target } from 'lucide-react'

export function TheAskSlide() {
  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/10 border border-brand-500/20">
          <Rocket className="h-4 w-4 text-brand-500" />
          <span className="text-body-sm text-brand-500 font-medium">Decision Time</span>
        </div>
        <h1 className="text-display-2xl text-text-primary">
          The Ask
        </h1>
        <p className="text-heading-lg text-text-secondary max-w-3xl mx-auto">
          Approve $72k investment to position Accenture Song as the market leader in AEO services
        </p>
      </div>

      {/* Investment Box */}
      <div className="bg-gradient-to-br from-brand-500/10 via-brand-500/5 to-semantic-success-light/10 border border-brand-500/20 rounded-3xl p-12 text-center space-y-8">
        <div className="space-y-4">
          <div className="text-body-md text-text-muted uppercase tracking-wider">Investment Required</div>
          <div className="text-display-2xl text-text-primary font-mono">$72,000</div>
          <div className="text-heading-md text-text-secondary">16-week development + $45/month infrastructure</div>
        </div>

        <div className="h-px bg-border w-32 mx-auto" />

        <div className="space-y-4">
          <div className="text-body-md text-text-muted uppercase tracking-wider">Expected Return</div>
          <div className="text-display-2xl text-semantic-success-light font-mono">$5.25M</div>
          <div className="text-heading-md text-text-secondary">Conservative projection (7 engagements at $750k avg)</div>
        </div>

        <div className="pt-6 border-t border-brand-500/20">
          <div className="inline-flex items-center gap-4 px-8 py-4 rounded-2xl bg-semantic-success-light/10 border border-semantic-success-light/20">
            <div className="text-body-md text-text-muted">ROI:</div>
            <div className="text-display-lg text-semantic-success-light font-mono">72x</div>
            <div className="text-body-md text-text-muted">Break even at 1 engagement</div>
          </div>
        </div>
      </div>

      {/* What You're Approving */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <Calendar className="h-5 w-5 text-brand-500" />
            </div>
            <h3 className="text-heading-sm text-text-primary">Timeline</h3>
          </div>
          <ul className="space-y-3 text-body-md text-text-secondary">
            <li className="flex items-start gap-3">
              <span className="text-brand-500 mt-1 font-mono">M4</span>
              <span>Platform MVP ready for pilot</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-brand-500 mt-1 font-mono">M6</span>
              <span>10 client assessments completed</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-brand-500 mt-1 font-mono">M9</span>
              <span>7 service engagements closed ($5.25M revenue)</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-brand-500 mt-1 font-mono">M12</span>
              <span>20+ engagements closed, platform proves ROI</span>
            </li>
          </ul>
        </div>

        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-semantic-success-light/10 flex items-center justify-center">
              <Target className="h-5 w-5 text-semantic-success-light" />
            </div>
            <h3 className="text-heading-sm text-text-primary">Strategic Value</h3>
          </div>
          <ul className="space-y-3 text-body-md text-text-secondary">
            <li className="flex items-start gap-3">
              <span className="text-semantic-success-light mt-1">✓</span>
              <span>Positions Accenture Song as AEO market leader</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-semantic-success-light mt-1">✓</span>
              <span>Creates recurring revenue stream (optimization retainers)</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-semantic-success-light mt-1">✓</span>
              <span>Differentiates from traditional SEO/content agencies</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-semantic-success-light mt-1">✓</span>
              <span>Builds proprietary methodology and IP</span>
            </li>
          </ul>
        </div>
      </div>

      {/* The Urgency */}
      <div className="bg-semantic-warning-light/10 border border-semantic-warning-light/20 rounded-2xl p-8">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-lg bg-semantic-warning-light/20 flex items-center justify-center flex-shrink-0">
            <Rocket className="h-6 w-6 text-semantic-warning-light" />
          </div>
          <div className="space-y-3">
            <h3 className="text-heading-md text-text-primary">The Urgency: First-Mover Advantage</h3>
            <ul className="space-y-2 text-body-md text-text-secondary">
              <li className="flex items-start gap-3">
                <span className="text-semantic-warning-light mt-1">→</span>
                <span>Market is &lt;2 years old, still fragmented</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-semantic-warning-light mt-1">→</span>
                <span>Profound dominates monitoring, but no one owns execution</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-semantic-warning-light mt-1">→</span>
                <span>By 2029, 30% of product decisions will be AI-driven</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-semantic-warning-light mt-1">→</span>
                <span>Late movers face "AI visibility cliff" (algorithmic obscurity)</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="text-center space-y-4 pt-8">
        <div className="text-heading-lg text-text-primary">
          Approve <span className="text-brand-500">$72k</span> to unlock <span className="text-semantic-success-light">$5M+</span> revenue stream
        </div>
        <div className="text-body-md text-text-muted">
          Position Accenture Song as market leader before competitors enter the space
        </div>
      </div>
    </div>
  )
}
