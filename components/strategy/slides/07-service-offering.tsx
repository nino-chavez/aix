'use client'

import { Clock } from 'lucide-react'

export function ServiceOfferingSlide() {
  const phases = [
    {
      phase: '1',
      title: 'Assessment',
      timeline: '1-2 weeks',
      deliverable: 'AEO Readiness Score Report',
      revenue: '$15-25k',
      aiqRole: 'Generate diagnostic in <2 hours',
      color: 'brand-500'
    },
    {
      phase: '2',
      title: 'Strategy',
      timeline: '2-4 weeks',
      deliverable: 'Prioritized AEO Roadmap',
      revenue: '$50-200k',
      aiqRole: 'Automated prompt discovery + gap analysis',
      color: 'brand-500'
    },
    {
      phase: '3',
      title: 'Content Production',
      timeline: '6-12 weeks',
      deliverable: '50-100 AEO-Optimized Pieces',
      revenue: '$100-300k',
      aiqRole: 'Content generation + optimization scoring',
      color: 'semantic-success-light'
    },
    {
      phase: '4',
      title: 'Implementation',
      timeline: '4-8 weeks',
      deliverable: 'Production AEO Infrastructure',
      revenue: '$75-150k',
      aiqRole: 'Technical deployment tracking',
      color: 'semantic-info-light'
    },
    {
      phase: '5',
      title: 'Optimization',
      timeline: '6-12 months',
      deliverable: 'Continuous Improvement',
      revenue: '$150-500k/year',
      aiqRole: 'Before/after ROI proof',
      color: 'semantic-warning-light'
    }
  ]

  return (
    <div className="max-w-6xl w-full space-y-12 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          Service Offering
        </div>
        <h1 className="text-display-lg text-text-primary">
          5-Phase Delivery Model
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          From $15k assessment to $500k/year retainer
        </p>
      </div>

      {/* Phases */}
      <div className="space-y-4">
        {phases.map((phase, index) => (
          <div key={index} className="bg-bg-secondary border border-border rounded-2xl p-6 hover:border-brand-500/30 transition-colors">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Phase Number */}
              <div className="md:col-span-1">
                <div className="h-12 w-12 rounded-full bg-brand-500/10 flex items-center justify-center">
                  <span className="text-heading-lg text-brand-500 font-mono">{phase.phase}</span>
                </div>
              </div>

              {/* Title & Timeline */}
              <div className="md:col-span-3 space-y-1">
                <h3 className="text-heading-sm text-text-primary">{phase.title}</h3>
                <div className="flex items-center gap-2 text-body-sm text-text-muted">
                  <Clock className="h-3 w-3" />
                  <span>{phase.timeline}</span>
                </div>
              </div>

              {/* Deliverable */}
              <div className="md:col-span-3 space-y-1">
                <div className="text-body-sm text-text-muted">Deliverable</div>
                <div className="text-body-md text-text-primary">{phase.deliverable}</div>
              </div>

              {/* Revenue */}
              <div className="md:col-span-2 space-y-1">
                <div className="text-body-sm text-text-muted">Revenue</div>
                <div className={`text-heading-sm text-${phase.color} font-mono`}>{phase.revenue}</div>
              </div>

              {/* AIQ Role */}
              <div className="md:col-span-3 space-y-1">
                <div className="text-body-sm text-text-muted">AIQ's Role</div>
                <div className="text-body-sm text-text-secondary">{phase.aiqRole}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Total Value */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-8">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="text-body-sm text-text-muted uppercase tracking-wider">Total Engagement Value</div>
            <div className="text-display-lg text-text-primary font-mono">$475k - $1.45M</div>
            <div className="text-body-md text-text-secondary">Per client engagement</div>
          </div>
          <div className="h-32 w-32 rounded-full bg-gradient-to-br from-brand-500/20 to-semantic-success-light/20 flex items-center justify-center">
            <div className="text-center">
              <div className="text-metric-lg text-semantic-success-light">5</div>
              <div className="text-body-xs text-text-muted">Phases</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
