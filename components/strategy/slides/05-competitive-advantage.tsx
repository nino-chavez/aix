'use client'

import { Shield, Zap, Target, Users, TrendingUp, Award } from 'lucide-react'

export function CompetitiveAdvantageSlide() {
  const gaps = [
    {
      icon: Zap,
      title: 'Actionability Gap',
      profound: 'Insights without execution',
      accenture: 'We execute, they just monitor',
      impact: '#1 user complaint',
      color: 'semantic-error-light'
    },
    {
      icon: TrendingUp,
      title: 'Platform Performance',
      profound: '10-15 sec load times, data corruption bugs',
      accenture: 'Internal tool, quality controlled',
      impact: 'High TCO savings',
      color: 'semantic-warning-light'
    },
    {
      icon: Users,
      title: 'Poor Onboarding',
      profound: 'Self-service cognitive load',
      accenture: 'Consultant-led strategic workshop',
      impact: '1 week → 2 hours time-to-value',
      color: 'semantic-warning-light'
    },
    {
      icon: Shield,
      title: 'Black-Box Methodology',
      profound: 'Proprietary algorithms, trust erosion',
      accenture: 'Transparent scoring, consultant validation',
      impact: 'Brand safety assured',
      color: 'semantic-info-light'
    },
    {
      icon: Target,
      title: 'Fragmented Vendors',
      profound: '3+ vendors, coordination overhead',
      accenture: 'Single accountability, guaranteed outcomes',
      impact: 'Reduced project risk',
      color: 'semantic-info-light'
    },
    {
      icon: Award,
      title: 'No Content Production',
      profound: 'Monitoring only, hire separately',
      accenture: '50-100 pieces at scale',
      impact: '$100-300k value-add',
      color: 'semantic-success-light'
    }
  ]

  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          Competitive Advantage
        </div>
        <h1 className="text-display-lg text-text-primary">
          The 6 Gaps We Exploit
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Based on third-party Profound teardown and user feedback
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {gaps.map((gap, index) => {
          const Icon = gap.icon
          return (
            <div key={index} className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className={`h-10 w-10 rounded-lg bg-${gap.color}/10 flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 text-${gap.color}`} />
                </div>
                <h3 className="text-heading-sm text-text-primary">{gap.title}</h3>
              </div>
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="text-body-sm text-text-muted">Profound's Problem:</div>
                  <div className="text-body-md text-semantic-error-light">{gap.profound}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-body-sm text-text-muted">Our Advantage:</div>
                  <div className="text-body-md text-semantic-success-light">{gap.accenture}</div>
                </div>
                <div className="pt-2 border-t border-border">
                  <div className="text-body-sm text-text-secondary italic">{gap.impact}</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-8 text-center space-y-4">
        <h3 className="text-heading-lg text-text-primary">Strategic Positioning</h3>
        <p className="text-body-lg text-text-secondary max-w-3xl mx-auto">
          We're not competing with Profound—we're the <span className="text-brand-500 font-semibold">"service wrapper"</span> that solves their actionability gap. Clients can keep Profound if they want; we'll integrate with it. <span className="text-text-primary font-semibold">Our value is execution, not monitoring.</span>
        </p>
      </div>
    </div>
  )
}
