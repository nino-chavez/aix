'use client'

import { Calendar, Target, CheckCircle, TrendingUp, Zap } from 'lucide-react'

export function LaunchPlanSlide() {
  const weeks = [
    {
      period: 'Weeks 1-3',
      phase: 'Phase 0',
      title: 'Pre-Implementation Audit & Remediation',
      builds: [
        'Code quality audit (TypeScript, architecture, testing)',
        'UI/UX audit (usability testing with 3-5 consultants)',
        'Functional audit (edge cases, multi-tenant RLS)',
        'Security audit (penetration testing, privilege escalation)'
      ],
      delivers: [
        'Baseline quality report (0-100 score)',
        'Go/No-Go decision with remediation plan',
        'Critical fixes implemented (technical debt, security gaps)'
      ],
      color: 'semantic-warning'
    },
    {
      period: 'Weeks 4-7',
      phase: 'Month 1',
      title: 'AEO Readiness Score MVP',
      builds: [
        'Scoring engine (4 dimensions, 0-100 scale)',
        'Multi-LLM visibility tracking (Claude, GPT-4, Gemini, Perplexity)',
        'White-label PDF report generation'
      ],
      delivers: [
        'First 3 pilot assessments',
        'Consultant feedback collection'
      ],
      color: 'brand-500'
    },
    {
      period: 'Weeks 8-11',
      phase: 'Month 2',
      title: 'Intelligence Layer',
      builds: [
        'Source authority analysis (Moz API: $599/mo)',
        'Competitive benchmarking automation',
        'Content gap analysis'
      ],
      delivers: [
        '10 total assessments completed',
        '3 service proposals created (targeting 50-70% close rate)'
      ],
      color: 'semantic-info'
    },
    {
      period: 'Weeks 12-15',
      phase: 'Month 3',
      title: 'Service Delivery Foundation',
      builds: [
        'Automated prompt discovery (leveraging ChatGPT\'s 85M daily searches)',
        'Content taxonomy classification',
        'ROI tracking (before/after metrics)'
      ],
      delivers: [
        'Platform feature-complete',
        'Ready for broader rollout (Month 4)'
      ],
      color: 'semantic-success'
    },
    {
      period: 'Weeks 16-19',
      phase: 'Month 4',
      title: 'Pilot Support & Polish',
      builds: [
        'Bug fixes based on pilot feedback',
        'Performance optimization (target <2 hour assessment generation)',
        'White-label customization features'
      ],
      delivers: [
        'Production-ready platform',
        'Consultant training materials'
      ],
      color: 'semantic-warning'
    }
  ]

  return (
    <div className="max-w-6xl w-full space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          Launch Plan
        </div>
        <h1 className="text-display-lg text-text-primary">
          19-Week Development Timeline
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Phase 0 audit (3 weeks) + 16-week platform development • Business ramp happens in parallel
        </p>
      </div>

      {/* Timeline */}
      <div className="space-y-4">
        {weeks.map((week, index) => (
          <div key={index} className="relative">
            {/* Connector Line */}
            {index < weeks.length - 1 && (
              <div className="absolute left-6 top-20 bottom-0 w-0.5 bg-border -mb-4" />
            )}

            <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
              {/* Header */}
              <div className="flex items-center gap-4">
                <div className={`h-12 w-12 rounded-full bg-${week.color}/10 border-2 border-${week.color} flex items-center justify-center relative z-10`}>
                  <Calendar className={`h-5 w-5 text-${week.color}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-heading-md text-text-primary">{week.title}</h3>
                    <span className="text-body-sm text-text-muted">({week.period})</span>
                  </div>
                </div>
              </div>

              {/* Content Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-16">
                {/* Build */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-body-sm text-text-muted">
                    <Target className="h-4 w-4" />
                    <span className="font-medium">Build</span>
                  </div>
                  <ul className="space-y-2">
                    {week.builds.map((build, i) => (
                      <li key={i} className="flex items-start gap-2 text-body-sm text-text-secondary">
                        <span className={`text-${week.color} mt-0.5`}>•</span>
                        <span>{build}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Deliver */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-body-sm text-text-muted">
                    <CheckCircle className="h-4 w-4" />
                    <span className="font-medium">Deliver</span>
                  </div>
                  <ul className="space-y-2">
                    {week.delivers.map((deliver, i) => (
                      <li key={i} className="flex items-start gap-2 text-body-sm text-text-secondary">
                        <CheckCircle className={`h-4 w-4 text-${week.color} mt-0.5`} />
                        <span>{deliver}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Business Ramp (Parallel Track) */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success/10 border border-brand-500/20 rounded-2xl p-8">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-full bg-semantic-success/10 border-2 border-semantic-success flex items-center justify-center flex-shrink-0">
            <TrendingUp className="h-5 w-5 text-semantic-success" />
          </div>
          <div className="space-y-4 flex-1">
            <div>
              <h3 className="text-heading-md text-text-primary">Months 4-9: Business Ramp (Parallel Track)</h3>
              <p className="text-body-md text-text-secondary mt-2">
                While engineering polishes the platform (Weeks 13-16), consultant training and sales ramp begins
              </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <div className="text-metric-lg text-semantic-success font-mono">15+</div>
                <div className="text-body-sm text-text-muted">Consultants trained</div>
              </div>
              <div className="space-y-1">
                <div className="text-metric-lg text-semantic-success font-mono">50+</div>
                <div className="text-body-sm text-text-muted">Assessments generated</div>
              </div>
              <div className="space-y-1">
                <div className="text-metric-lg text-semantic-success font-mono">35+</div>
                <div className="text-body-sm text-text-muted">Engagements closed</div>
              </div>
              <div className="space-y-1">
                <div className="text-metric-lg text-semantic-success font-mono">70%</div>
                <div className="text-body-sm text-text-muted">Target conversion rate</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Red Team Note */}
      <div className="bg-semantic-info/10 border border-semantic-info/20 rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <Zap className="h-5 w-5 text-semantic-info flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h3 className="text-heading-sm text-text-primary">Phase 0: Why Audit First?</h3>
            <p className="text-body-sm text-text-secondary">
              Current prototype built by solo engineer using AI coding agents (Claude Code, Cursor). Professional team requires baseline quality assessment (code, UI/UX, functional, security) to identify technical debt and security vulnerabilities before $108k implementation investment. 19-week total timeline = 3 weeks audit + 16 weeks platform development.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
