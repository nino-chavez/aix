'use client'

import { CheckCircle, Calendar, Users, Code, Rocket, FileText } from 'lucide-react'

export function NextStepsSlide() {
  const immediateActions = [
    {
      icon: CheckCircle,
      title: 'Executive Approval',
      timeline: 'This week',
      description: 'Leadership sign-off on $72k investment',
      status: 'pending'
    },
    {
      icon: Code,
      title: 'Assign Engineering Resources',
      timeline: 'Week 1-2',
      description: '1 senior full-stack engineer for 16 weeks',
      status: 'pending'
    },
    {
      icon: Users,
      title: 'Consultant Pilot Selection',
      timeline: 'Week 2-3',
      description: '3-5 friendly clients for early assessments',
      status: 'pending'
    },
    {
      icon: FileText,
      title: 'Training Program Design',
      timeline: 'Week 3-4',
      description: 'How consultants use AIQ for sales',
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
          Engineering kickoff within 2 weeks of approval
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

      {/* 90-Day Milestones */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-8 space-y-6">
        <h3 className="text-heading-lg text-text-primary">90-Day Milestones</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Month 1 */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 border border-brand-500/30">
              <span className="text-body-sm text-brand-500 font-medium">Month 1</span>
            </div>
            <ul className="space-y-2 text-body-sm text-text-secondary">
              <li className="flex items-start gap-2">
                <span className="text-brand-500 mt-1">✓</span>
                <span>Phase 1 complete: AEO Readiness Score MVP</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-500 mt-1">✓</span>
                <span>First 3 pilot assessments generated</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-500 mt-1">✓</span>
                <span>Consultant feedback collected</span>
              </li>
            </ul>
          </div>

          {/* Month 2 */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-semantic-info-light/20 border border-semantic-info-light/30">
              <span className="text-body-sm text-semantic-info-light font-medium">Month 2</span>
            </div>
            <ul className="space-y-2 text-body-sm text-text-secondary">
              <li className="flex items-start gap-2">
                <span className="text-semantic-info-light mt-1">✓</span>
                <span>Phase 2 complete: Source intelligence + competitive analysis</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-info-light mt-1">✓</span>
                <span>10 total assessments generated</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-info-light mt-1">✓</span>
                <span>3 service proposals created</span>
              </li>
            </ul>
          </div>

          {/* Month 3 */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-semantic-success-light/20 border border-semantic-success-light/30">
              <span className="text-body-sm text-semantic-success-light font-medium">Month 3</span>
            </div>
            <ul className="space-y-2 text-body-sm text-text-secondary">
              <li className="flex items-start gap-2">
                <span className="text-semantic-success-light mt-1">✓</span>
                <span>Phase 3 complete: Gap analysis + discovery</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-success-light mt-1">✓</span>
                <span>First 2 engagements closed ($1.5M+ revenue)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-semantic-success-light mt-1">✓</span>
                <span>Platform ROI validated</span>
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
