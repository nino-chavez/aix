'use client'

import { Calendar, Target, CheckCircle, TrendingUp } from 'lucide-react'

export function LaunchPlanSlide() {
  const months = [
    {
      month: 'Month 1',
      weeks: 'Weeks 1-4',
      title: 'AEO Readiness Score MVP',
      builds: [
        'Scoring engine (4 dimensions, 0-100 scale)',
        'Multi-LLM visibility tracking',
        'White-label PDF report generation'
      ],
      delivers: [
        'First 3 pilot assessments',
        'Consultant feedback collection'
      ],
      color: 'brand-500'
    },
    {
      month: 'Month 2',
      weeks: 'Weeks 5-8',
      title: 'Intelligence Layer',
      builds: [
        'Source authority analysis (Moz/Ahrefs)',
        'Competitive benchmarking automation',
        'Content gap analysis'
      ],
      delivers: [
        '10 total assessments',
        '3 service proposals created'
      ],
      color: 'semantic-info-light'
    },
    {
      month: 'Month 3',
      weeks: 'Weeks 9-12',
      title: 'Service Delivery Foundation',
      builds: [
        'Automated prompt discovery',
        'Content taxonomy classification',
        'ROI tracking (before/after metrics)'
      ],
      delivers: [
        'First 2 engagements closed ($1.5M+ revenue)',
        'Platform ROI validated'
      ],
      color: 'semantic-success-light'
    }
  ]

  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          90-Day Launch Plan
        </div>
        <h1 className="text-display-lg text-text-primary">
          Month-by-Month Milestones
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          First 2 engagements closed by Month 3
        </p>
      </div>

      {/* Timeline */}
      <div className="space-y-6">
        {months.map((month, index) => (
          <div key={index} className="relative">
            {/* Connector Line */}
            {index < months.length - 1 && (
              <div className="absolute left-6 top-20 bottom-0 w-0.5 bg-border -mb-6" />
            )}

            <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
              {/* Header */}
              <div className="flex items-center gap-4">
                <div className={`h-12 w-12 rounded-full bg-${month.color}/10 border-2 border-${month.color} flex items-center justify-center relative z-10`}>
                  <Calendar className={`h-5 w-5 text-${month.color}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-heading-md text-text-primary">{month.title}</h3>
                    <span className="text-body-sm text-text-muted">({month.weeks})</span>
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
                    {month.builds.map((build, i) => (
                      <li key={i} className="flex items-start gap-2 text-body-sm text-text-secondary">
                        <span className={`text-${month.color} mt-0.5`}>•</span>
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
                    {month.delivers.map((deliver, i) => (
                      <li key={i} className="flex items-start gap-2 text-body-sm text-text-secondary">
                        <CheckCircle className={`h-4 w-4 text-${month.color} mt-0.5`} />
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

      {/* Months 4-6 */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-8">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-full bg-semantic-success-light/10 border-2 border-semantic-success-light flex items-center justify-center flex-shrink-0">
            <TrendingUp className="h-5 w-5 text-semantic-success-light" />
          </div>
          <div className="space-y-4 flex-1">
            <div>
              <h3 className="text-heading-md text-text-primary">Months 4-6: Scale & Prove</h3>
              <p className="text-body-md text-text-secondary mt-2">Platform validation and growth phase</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <div className="text-metric-lg text-semantic-success-light font-mono">15+</div>
                <div className="text-body-sm text-text-muted">Consultants trained</div>
              </div>
              <div className="space-y-1">
                <div className="text-metric-lg text-semantic-success-light font-mono">50+</div>
                <div className="text-body-sm text-text-muted">Assessments generated</div>
              </div>
              <div className="space-y-1">
                <div className="text-metric-lg text-semantic-success-light font-mono">35+</div>
                <div className="text-body-sm text-text-muted">Engagements closed</div>
              </div>
              <div className="space-y-1">
                <div className="text-metric-lg text-semantic-success-light font-mono">$26M+</div>
                <div className="text-body-sm text-text-muted">Pipeline value</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
