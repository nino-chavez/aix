'use client'

import { TrendingUp, DollarSign, Clock, Zap } from 'lucide-react'

export function TheOpportunitySlide() {
  return (
    <div className="max-w-6xl w-full space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          The Opportunity
        </div>
        <h1 className="text-display-lg text-text-primary">
          Exploding AEO Market
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          24-month strategic arbitrage window before market consolidates
        </p>
      </div>

      {/* Traffic Shift Acceleration */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success-light/10 border border-brand-500/20 rounded-2xl p-8 space-y-6">
        <div className="flex items-center gap-3">
          <TrendingUp className="h-6 w-6 text-brand-500" />
          <h3 className="text-heading-lg text-text-primary">Traffic Shift is Accelerating</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="text-metric-2xl text-brand-500">+182%</div>
            <div className="text-body-lg text-text-primary">ChatGPT Growth YoY</div>
            <div className="text-body-sm text-text-muted">5.14B monthly visits (April 2025)</div>
          </div>
          <div className="space-y-2">
            <div className="text-metric-2xl text-semantic-success-light">+145x</div>
            <div className="text-body-lg text-text-primary">Referral Traffic Increase</div>
            <div className="text-body-sm text-text-muted">Since search launch (mid-2024)</div>
          </div>
          <div className="space-y-2">
            <div className="text-metric-2xl text-semantic-warning-light">-15.5%</div>
            <div className="text-body-lg text-text-primary">Google CTR Drop</div>
            <div className="text-body-sm text-text-muted">From AI Overviews absorbing clicks</div>
          </div>
        </div>
      </div>

      {/* Profound Pricing Validates Market */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <DollarSign className="h-5 w-5 text-semantic-success-light" />
            <h3 className="text-heading-sm text-text-primary">Profound Validates Willingness to Pay</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Profound pricing</span>
              <span className="text-body-md text-text-primary font-mono">$499/mo</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">vs. Market average</span>
              <span className="text-body-md text-text-primary font-mono">$337/mo</span>
            </div>
            <div className="pt-3 border-t border-border flex items-center justify-between">
              <span className="text-body-md text-text-primary font-semibold">Premium charged</span>
              <span className="text-heading-md text-semantic-success-light font-mono">+48%</span>
            </div>
            <div className="pt-3 text-body-sm text-text-muted">
              Market has demonstrated willingness to pay for AI visibility
            </div>
          </div>
        </div>

        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Zap className="h-5 w-5 text-brand-500" />
            <h3 className="text-heading-sm text-text-primary">Our Value is 79-242x Higher</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Profound annual</span>
              <span className="text-body-md text-text-primary font-mono">$5,988</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Our service (conservative)</span>
              <span className="text-body-md text-text-primary font-mono">$475k</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Our service (enterprise)</span>
              <span className="text-body-md text-text-primary font-mono">$1.45M</span>
            </div>
            <div className="pt-3 border-t border-border">
              <span className="text-body-md text-brand-500 font-semibold">We execute, they just monitor</span>
            </div>
          </div>
        </div>
      </div>

      {/* Market Window */}
      <div className="bg-semantic-warning-dark/20 border border-semantic-warning-light/40 rounded-2xl p-8 space-y-4">
        <div className="flex items-center gap-3">
          <Clock className="h-6 w-6 text-semantic-warning-light" />
          <h3 className="text-heading-md text-text-primary">24-Month Strategic Arbitrage Window</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <div className="text-body-md text-text-primary font-semibold">2025-2026</div>
            <div className="text-body-sm text-text-secondary">First movers establish methodology and capture enterprise clients with 20+ case studies before competition arrives</div>
          </div>
          <div className="space-y-2">
            <div className="text-body-md text-text-primary font-semibold">2026-2027</div>
            <div className="text-body-sm text-text-secondary">Deloitte, Publicis, WPP respond. Market consolidates around 2-3 dominant players with proven ROI</div>
          </div>
          <div className="space-y-2">
            <div className="text-body-md text-text-primary font-semibold">2027+</div>
            <div className="text-body-sm text-text-secondary">Late movers face "AI visibility cliff" — margins compress, competition intensifies, commoditization begins</div>
          </div>
        </div>
      </div>
    </div>
  )
}
