'use client'

import { Target, Zap, Award, TrendingUp } from 'lucide-react'

export function TheOpportunitySlide() {
  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          The Opportunity
        </div>
        <h1 className="text-display-lg text-text-primary">
          The Accenture Song Solution
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Complete end-to-end AEO services with single accountability and guaranteed ROI
        </p>
      </div>

      {/* Hero Value Prop */}
      <div className="bg-gradient-to-br from-brand-500/10 via-brand-500/5 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-12 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/20 border border-brand-500/30">
          <Award className="h-4 w-4 text-brand-500" />
          <span className="text-body-sm text-brand-500 font-medium">Engagement Value</span>
        </div>
        <div className="space-y-3">
          <div className="text-display-2xl text-text-primary font-mono">
            $475k - $1.45M
          </div>
          <div className="text-heading-md text-text-secondary">
            Per client engagement
          </div>
        </div>
      </div>

      {/* What We Offer vs Current Approach */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current Fragmented Approach */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-border">
            <div className="h-10 w-10 rounded-lg bg-semantic-error-light/10 flex items-center justify-center">
              <Target className="h-5 w-5 text-semantic-error-light" />
            </div>
            <h3 className="text-heading-sm text-text-primary">Current Fragmented Approach</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <span className="text-semantic-error-light mt-1">✗</span>
              <div>
                <div className="text-body-md text-text-primary">Profound for insights</div>
                <div className="text-body-sm text-text-muted">$6k/year, no execution</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-semantic-error-light mt-1">✗</span>
              <div>
                <div className="text-body-md text-text-primary">Content agency</div>
                <div className="text-body-sm text-text-muted">$100-150k, no AI data</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-semantic-error-light mt-1">✗</span>
              <div>
                <div className="text-body-md text-text-primary">Technical SEO team</div>
                <div className="text-body-sm text-text-muted">$75-150k, separate vendor</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-semantic-error-light mt-1">✗</span>
              <div>
                <div className="text-body-md text-text-primary">Coordination overhead</div>
                <div className="text-body-sm text-text-muted">No single accountability</div>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-border">
            <div className="text-heading-md text-semantic-error-light font-mono">$225-325k/year</div>
            <div className="text-body-sm text-text-muted">Fragmented, uncertain outcomes</div>
          </div>
        </div>

        {/* Accenture Song + AIQ */}
        <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-brand-500/20">
            <div className="h-10 w-10 rounded-lg bg-brand-500/20 flex items-center justify-center">
              <Zap className="h-5 w-5 text-brand-500" />
            </div>
            <h3 className="text-heading-sm text-text-primary">Accenture Song + AIQ</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <span className="text-semantic-success-light mt-1">✓</span>
              <div>
                <div className="text-body-md text-text-primary">Free diagnostic included</div>
                <div className="text-body-sm text-text-muted">AEO Readiness Score</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-semantic-success-light mt-1">✓</span>
              <div>
                <div className="text-body-md text-text-primary">50-100 optimized content pieces</div>
                <div className="text-body-sm text-text-muted">AI-ready, citation-optimized</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-semantic-success-light mt-1">✓</span>
              <div>
                <div className="text-body-md text-text-primary">Technical implementation</div>
                <div className="text-body-sm text-text-muted">Schema, crawlers, CDN optimization</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-semantic-success-light mt-1">✓</span>
              <div>
                <div className="text-body-md text-text-primary">Guaranteed ROI proof</div>
                <div className="text-body-sm text-text-muted">Before/after tracking</div>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-brand-500/20">
            <div className="text-heading-md text-semantic-success-light font-mono">$475k-$1.45M</div>
            <div className="text-body-sm text-text-muted">Complete solution, single accountability</div>
          </div>
        </div>
      </div>

      {/* Value Proposition */}
      <div className="bg-bg-secondary border border-border rounded-2xl p-8">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-lg bg-brand-500/10 flex items-center justify-center flex-shrink-0">
            <TrendingUp className="h-6 w-6 text-brand-500" />
          </div>
          <div className="space-y-2">
            <h3 className="text-heading-md text-text-primary">The Value Proposition</h3>
            <p className="text-body-lg text-text-secondary">
              Why pay <span className="text-semantic-warning-light font-semibold">$325k across 3 fragmented vendors</span> when Accenture Song delivers assessment, strategy, content, <span className="text-text-primary font-semibold">AND</span> implementation with guaranteed ROI?
            </p>
            <p className="text-body-md text-text-muted pt-2">
              If AI visibility drives even 10% revenue lift, investment pays for itself.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
