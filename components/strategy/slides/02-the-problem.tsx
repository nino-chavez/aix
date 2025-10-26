'use client'

import { AlertCircle, Users, DollarSign, TrendingUp } from 'lucide-react'

export function TheProblemSlide() {
  return (
    <div className="max-w-6xl w-full space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          The Problem
        </div>
        <h1 className="text-display-lg text-text-primary">
          The AI Search Revolution
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Market behavior has fundamentally shifted, but solutions remain fragmented
        </p>
      </div>

      {/* Market Shift Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="space-y-2">
          <div className="text-metric-xl text-brand-500">5.14B</div>
          <div className="text-body-md text-text-secondary">Monthly ChatGPT visits</div>
          <div className="text-body-sm text-text-muted">+182% YoY growth</div>
        </div>
        <div className="space-y-2">
          <div className="text-metric-xl text-brand-500">85M</div>
          <div className="text-body-md text-text-secondary">Daily ChatGPT searches</div>
          <div className="text-body-sm text-text-muted">1% of Google's market</div>
        </div>
        <div className="space-y-2">
          <div className="text-metric-xl text-brand-500">+145x</div>
          <div className="text-body-md text-text-secondary">ChatGPT referral traffic</div>
          <div className="text-body-sm text-text-muted">Since search launch (2024)</div>
        </div>
        <div className="space-y-2">
          <div className="text-metric-xl text-brand-500">25%</div>
          <div className="text-body-md text-text-secondary">Organic search → AI by 2026</div>
          <div className="text-body-sm text-text-muted">Gartner prediction</div>
        </div>
      </div>

      {/* The Visibility Gap */}
      <div className="bg-semantic-error-dark/20 border border-semantic-error-dark/40 rounded-2xl p-8 space-y-4">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-lg bg-semantic-error-light/10 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="h-6 w-6 text-semantic-error-light" />
          </div>
          <div className="space-y-2">
            <h3 className="text-heading-md text-text-primary">The Visibility Gap</h3>
            <p className="text-body-lg text-text-secondary italic">
              "Your company could be mentioned in 10,000 ChatGPT conversations today with zero visibility into what's being said or how you're being recommended."
            </p>
          </div>
        </div>
      </div>

      {/* Client Challenge */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current Approach */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <DollarSign className="h-5 w-5 text-semantic-warning-light" />
            <h3 className="text-heading-sm text-text-primary">What Clients Pay Today</h3>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Profound AI monitoring</span>
              <span className="text-body-md text-text-primary font-mono">$6k/year</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Content agency</span>
              <span className="text-body-md text-text-primary font-mono">$100-150k</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-body-md text-text-secondary">Technical SEO team</span>
              <span className="text-body-md text-text-primary font-mono">$75-150k</span>
            </div>
            <div className="pt-3 border-t border-border flex items-center justify-between">
              <span className="text-body-md text-text-primary font-semibold">Total Annual Cost</span>
              <span className="text-heading-md text-semantic-warning-light font-mono">$225-325k</span>
            </div>
          </div>
        </div>

        {/* The Pain */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-semantic-error-light" />
            <h3 className="text-heading-sm text-text-primary">The Coordination Nightmare</h3>
          </div>
          <ul className="space-y-3 text-body-md text-text-secondary">
            <li className="flex items-start gap-3">
              <span className="text-semantic-error-light mt-1">✗</span>
              <span>3+ vendors with no single accountability</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-semantic-error-light mt-1">✗</span>
              <span>Profound shows problems, doesn't fix them</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-semantic-error-light mt-1">✗</span>
              <span>Agencies don't have AI visibility data</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-semantic-error-light mt-1">✗</span>
              <span>No guaranteed outcomes or ROI proof</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Quote */}
      <div className="bg-bg-secondary/50 border-l-4 border-brand-500 rounded-r-2xl p-6">
        <p className="text-heading-sm text-text-primary italic">
          "We pay $500/month for Profound and still don't know what to do with the data."
        </p>
        <p className="text-body-sm text-text-muted mt-3">
          — Enterprise Marketing Leader, Fortune 500
        </p>
      </div>
    </div>
  )
}
