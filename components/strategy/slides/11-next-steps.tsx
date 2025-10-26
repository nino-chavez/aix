'use client'

import { CheckCircle, Calendar, Users, Code, Rocket, FileText } from 'lucide-react'

export function NextStepsSlide() {
  const immediateActions = [
    {
      icon: CheckCircle,
      title: 'Executive Approval',
      timeline: 'This week',
      description: 'Leadership sign-off on $153k investment ($45k audit + $108k implementation)',
      status: 'pending'
    },
    {
      icon: Code,
      title: 'Phase 0: Assign Audit Team',
      timeline: 'Week 1',
      description: 'Senior Engineer L10, UX Designer, QA Engineer, Security Consultant',
      status: 'pending'
    },
    {
      icon: CheckCircle,
      title: 'Phase 0: Baseline Audit',
      timeline: 'Week 1-2',
      description: 'Code quality, UI/UX, functional, security assessment (0-100 score)',
      status: 'pending'
    },
    {
      icon: CheckCircle,
      title: 'Phase 0: Go/No-Go Decision',
      timeline: 'Week 3',
      description: 'Remediation complete, proceed vs. restart decision',
      status: 'pending'
    },
    {
      icon: Code,
      title: 'Assign Implementation Team',
      timeline: 'Week 4',
      description: 'Senior Engineer, Product Owner, UX Designer, QA Specialist (lean team)',
      status: 'pending'
    },
    {
      icon: Users,
      title: 'Consultant Pilot Selection',
      timeline: 'Week 4-5',
      description: '3-5 friendly clients for early assessments',
      status: 'pending'
    },
    {
      icon: Rocket,
      title: 'Phase 1 Kickoff',
      timeline: 'Week 5',
      description: 'AEO Readiness Score MVP development begins',
      status: 'pending'
    }
  ]

  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          Next Steps
        </div>
        <h1 className="text-display-lg text-text-primary">
          Timeline & Immediate Actions
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Phase 0 audit starts Week 1 • Implementation kickoff Week 5 (if Go decision)
        </p>
      </div>

      {/* Immediate Actions Timeline */}
      <div className="space-y-4">
        {immediateActions.map((action, index) => {
          const Icon = action.icon
          return (
            <div key={index} className="relative">
              {/* Connector Line */}
              {index < immediateActions.length - 1 && (
                <div className="absolute left-6 top-16 bottom-0 w-0.5 bg-border -mb-4" />
              )}

              <div className="bg-bg-secondary border border-border rounded-2xl p-6 hover:border-brand-500/30 transition-colors">
                <div className="flex items-start gap-6">
                  {/* Icon */}
                  <div className="h-12 w-12 rounded-full bg-brand-500/10 border-2 border-brand-500/30 flex items-center justify-center flex-shrink-0 relative z-10">
                    <Icon className="h-5 w-5 text-brand-500" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-heading-sm text-text-primary">{action.title}</h3>
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-bg-tertiary border border-border">
                        <Calendar className="h-3 w-3 text-text-muted" />
                        <span className="text-body-sm text-text-secondary">{action.timeline}</span>
                      </div>
                    </div>
                    <p className="text-body-md text-text-secondary">{action.description}</p>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Key Milestones */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-8 space-y-6">
        <h3 className="text-heading-lg text-text-primary">Key Milestones (19 Weeks)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Phase 0 */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-semantic-warning/20 border border-semantic-warning/30">
              <span className="text-body-sm text-semantic-warning font-medium">Phase 0 (Weeks 1-3)</span>
            </div>
            <ul className="space-y-2 text-body-sm text-text-secondary">
              <li className="flex items-start gap-2">
                <span className="text-semantic-warning mt-1">✓</span>
                <span>Baseline quality audit complete (0-100 score)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-warning mt-1">✓</span>
                <span>Critical remediation implemented</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-warning mt-1">✓</span>
                <span>Go/No-Go decision approved</span>
              </li>
            </ul>
          </div>

          {/* Phase 1-2 */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 border border-brand-500/30">
              <span className="text-body-sm text-brand-500 font-medium">Phase 1-2 (Weeks 4-11)</span>
            </div>
            <ul className="space-y-2 text-body-sm text-text-secondary">
              <li className="flex items-start gap-2">
                <span className="text-brand-500 mt-1">✓</span>
                <span>AEO Readiness Score MVP complete</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-500 mt-1">✓</span>
                <span>Intelligence layer + competitive benchmarking</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-500 mt-1">✓</span>
                <span>10 assessments generated, 3 proposals created</span>
              </li>
            </ul>
          </div>

          {/* Phase 3-5 */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-semantic-success-light/20 border border-semantic-success-light/30">
              <span className="text-body-sm text-semantic-success-light font-medium">Phase 3-5 (Weeks 12-19)</span>
            </div>
            <ul className="space-y-2 text-body-sm text-text-secondary">
              <li className="flex items-start gap-2">
                <span className="text-semantic-success-light mt-1">✓</span>
                <span>Service delivery foundation + ROI tracking</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-success-light mt-1">✓</span>
                <span>Platform feature-complete and production-ready</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-success-light mt-1">✓</span>
                <span>First engagements closed, ROI validated</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Resources & Documentation */}
      <div className="bg-bg-secondary border border-border rounded-2xl p-8 space-y-4">
        <h3 className="text-heading-md text-text-primary">Complete Strategy Documentation</h3>
        <p className="text-body-md text-text-secondary">
          All 13 documents are production-ready and available in <span className="text-brand-500 font-mono">/docs/strategy/</span>
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted font-medium">For Leadership</div>
            <ul className="space-y-1 text-body-sm text-text-secondary">
              <li>• Executive Briefing (business case)</li>
              <li>• Competitive Intelligence</li>
              <li>• Strategic Overview</li>
            </ul>
          </div>
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted font-medium">For Sales</div>
            <ul className="space-y-1 text-body-sm text-text-secondary">
              <li>• Sales Playbook (scripts, objections)</li>
              <li>• Service Framework (AEO Score)</li>
              <li>• Pricing & Value Models</li>
            </ul>
          </div>
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted font-medium">For Engineering</div>
            <ul className="space-y-1 text-body-sm text-text-secondary">
              <li>• Platform Roadmap (16-week plan)</li>
              <li>• Technical Architecture</li>
              <li>• Feature Priorities</li>
            </ul>
          </div>
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted font-medium">For QA/UAT</div>
            <ul className="space-y-1 text-body-sm text-text-secondary">
              <li>• Success Criteria & KPIs</li>
              <li>• UAT Framework</li>
              <li>• Pilot Plan</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div className="text-center space-y-4 pt-8 border-t border-border">
        <div className="text-heading-lg text-text-primary">
          Ready to begin?
        </div>
        <div className="text-body-lg text-text-secondary">
          Leadership can approve today, sales can pitch tomorrow, engineering can start next week.
        </div>
      </div>
    </div>
  )
}
