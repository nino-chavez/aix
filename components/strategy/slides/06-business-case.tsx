'use client'

export function BusinessCaseSlide() {
  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          Business Case
        </div>
        <h1 className="text-display-lg text-text-primary">
          $72k → $5.25M
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          72x ROI, break even at 1 engagement
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h3 className="text-heading-md text-text-primary">Investment Required</h3>
          <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Development (16 weeks)</span>
              <span className="text-heading-sm text-text-primary font-mono">$72,000</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Infrastructure (monthly)</span>
              <span className="text-heading-sm text-text-primary font-mono">$45</span>
            </div>
            <div className="pt-4 border-t border-border flex items-center justify-between">
              <span className="text-body-md text-text-primary font-semibold">Year 1 Total</span>
              <span className="text-heading-lg text-semantic-warning-light font-mono">$72,690</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-heading-md text-text-primary">Conservative Returns</h3>
          <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <div className="text-body-sm text-text-muted">10 assessments × 70% conversion</div>
              <div className="text-heading-sm text-text-primary font-mono">7 engagements</div>
            </div>
            <div className="space-y-1">
              <div className="text-body-sm text-text-muted">Average engagement value</div>
              <div className="text-heading-sm text-text-primary font-mono">$750k</div>
            </div>
            <div className="pt-4 border-t border-brand-500/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-body-md text-text-primary font-semibold">Total Revenue</span>
                <span className="text-heading-lg text-semantic-success-light font-mono">$5.25M</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body-md text-text-primary font-semibold">ROI</span>
                <span className="text-display-lg text-semantic-success-light font-mono">72x</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 text-center space-y-3">
          <div className="text-body-sm text-text-muted">Conservative</div>
          <div className="text-metric-xl text-text-primary font-mono">17x</div>
          <div className="text-body-sm text-text-secondary">50% conv, $500k avg</div>
        </div>
        <div className="bg-gradient-to-br from-brand-500/20 to-semantic-success-light/20 border border-brand-500/30 rounded-2xl p-6 text-center space-y-3">
          <div className="text-body-sm text-brand-500 font-medium">Base Case</div>
          <div className="text-metric-xl text-semantic-success-light font-mono">72x</div>
          <div className="text-body-sm text-text-primary">70% conv, $750k avg</div>
        </div>
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 text-center space-y-3">
          <div className="text-body-sm text-text-muted">Best Case</div>
          <div className="text-metric-xl text-text-primary font-mono">110x</div>
          <div className="text-body-sm text-text-secondary">80% conv, $1M avg</div>
        </div>
      </div>

      <div className="bg-bg-secondary border border-border rounded-2xl p-6">
        <h3 className="text-heading-sm text-text-primary mb-4">Strategic Value</h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <li className="flex items-start gap-3">
            <span className="text-brand-500 mt-1">✓</span>
            <span className="text-body-md text-text-secondary">Positions Accenture Song as AEO market leader</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-brand-500 mt-1">✓</span>
            <span className="text-body-md text-text-secondary">Creates recurring revenue stream (optimization retainers)</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-brand-500 mt-1">✓</span>
            <span className="text-body-md text-text-secondary">Differentiates from traditional SEO/content agencies</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-brand-500 mt-1">✓</span>
            <span className="text-body-md text-text-secondary">Builds proprietary methodology and IP</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
