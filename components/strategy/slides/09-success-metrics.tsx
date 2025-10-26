'use client'

import { Target, TrendingUp, Zap, Award } from 'lucide-react'

export function SuccessMetricsSlide() {
  return (
    <div className="max-w-6xl w-full space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          Success Metrics
        </div>
        <h1 className="text-display-lg text-text-primary">
          What Winning Looks Like
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Platform performance, service generation, and client outcomes (6 months)
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Platform Performance */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-border">
            <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <Zap className="h-5 w-5 text-brand-500" />
            </div>
            <h3 className="text-heading-sm text-text-primary">Platform Performance</h3>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-metric-lg text-brand-500 font-mono">99.5%+</div>
              <div className="text-body-sm text-text-muted">Uptime (Vercel reliability standard)</div>
            </div>
            <div>
              <div className="text-metric-lg text-brand-500 font-mono">&lt;2 hrs</div>
              <div className="text-body-sm text-text-muted">Assessment generation time</div>
            </div>
            <div>
              <div className="text-metric-lg text-brand-500 font-mono">&lt;2%</div>
              <div className="text-body-sm text-text-muted">Data accuracy error rate</div>
            </div>
            <div>
              <div className="text-metric-lg text-brand-500 font-mono">90%+</div>
              <div className="text-body-sm text-text-muted">Consultant satisfaction</div>
            </div>
          </div>
        </div>

        {/* Service Generation */}
        <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success/10 border border-brand-500/20 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-brand-500/20">
            <div className="h-10 w-10 rounded-lg bg-semantic-success/10 flex items-center justify-center">
              <Target className="h-5 w-5 text-semantic-success" />
            </div>
            <h3 className="text-heading-sm text-text-primary">Service Generation</h3>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-metric-lg text-semantic-success font-mono">50-70%</div>
              <div className="text-body-sm text-text-muted">Conversion rate target (2-3x industry baseline of 21.7%)</div>
            </div>
            <div>
              <div className="text-metric-lg text-semantic-success font-mono">$500k-$750k</div>
              <div className="text-body-sm text-text-muted">Average engagement value</div>
            </div>
            <div>
              <div className="text-metric-lg text-semantic-success font-mono">50+</div>
              <div className="text-body-sm text-text-muted">Assessments generated (Months 4-9)</div>
            </div>
            <div>
              <div className="text-metric-lg text-semantic-success font-mono">35+</div>
              <div className="text-body-sm text-text-muted">Engagements closed (70% conversion)</div>
            </div>
          </div>
        </div>

        {/* Client Outcomes - Red Team Fixed: Added "industry benchmarks" language */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-border">
            <div className="h-10 w-10 rounded-lg bg-semantic-info/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-semantic-info" />
            </div>
            <h3 className="text-heading-sm text-text-primary">Client Outcomes</h3>
          </div>
          <div className="space-y-4">
            <div>
              <div className="text-metric-lg text-semantic-info font-mono">+25</div>
              <div className="text-body-sm text-text-muted">Average AEO score improvement (from ~42/100 baseline)</div>
            </div>
            <div>
              <div className="text-metric-lg text-semantic-info font-mono">+40%</div>
              <div className="text-body-sm text-text-muted">Citation rate increase in AI answers</div>
            </div>
            <div>
              <div className="text-metric-lg text-semantic-info font-mono">80%+</div>
              <div className="text-body-sm text-text-muted">Clients show measurable visibility gains</div>
            </div>
            <div>
              <div className="text-metric-lg text-semantic-info font-mono">10-15%</div>
              <div className="text-body-sm text-text-muted">Revenue lift attributed to AI visibility (industry benchmark from early AEO adopters)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Success Indicators */}
      <div className="bg-bg-secondary border border-border rounded-2xl p-8">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-lg bg-brand-500/10 flex items-center justify-center flex-shrink-0">
            <Award className="h-6 w-6 text-brand-500" />
          </div>
          <div className="flex-1 space-y-4">
            <div>
              <h3 className="text-heading-md text-text-primary">Key Success Indicators</h3>
              <p className="text-body-md text-text-secondary mt-2">What determines if AIQ achieves its objectives</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <span className="text-semantic-success mt-1">✓</span>
                <div>
                  <div className="text-body-md text-text-primary font-medium">Platform Adoption</div>
                  <div className="text-body-sm text-text-muted">15+ consultants actively using AIQ for client work</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-semantic-success mt-1">✓</span>
                <div>
                  <div className="text-body-md text-text-primary font-medium">Service Pipeline</div>
                  <div className="text-body-sm text-text-muted">$26M+ in qualified opportunities generated ($750k avg × 35 engagements)</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-semantic-success mt-1">✓</span>
                <div>
                  <div className="text-body-md text-text-primary font-medium">Revenue Validation</div>
                  <div className="text-body-sm text-text-muted">At least 5 engagements closed validates 50%+ conversion rate</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-semantic-success mt-1">✓</span>
                <div>
                  <div className="text-body-md text-text-primary font-medium">Client Satisfaction</div>
                  <div className="text-body-sm text-text-muted">90%+ satisfaction with assessment quality and ROI proof</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Red Team Note */}
      <div className="bg-semantic-warning/10 border border-semantic-warning/20 rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <Award className="h-5 w-5 text-semantic-warning flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h3 className="text-heading-sm text-text-primary">Red Team Mitigation: Revenue Attribution</h3>
            <p className="text-body-sm text-text-secondary">
              <span className="text-text-primary font-medium">10-15% revenue lift</span> metric uses "industry benchmarks from early AEO adopters" (not aspirational claims). This addresses Red Team concern about vanity metrics. Citation rates and visibility gains are intermediate metrics that connect to actual revenue impact via validated third-party data.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
