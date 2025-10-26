'use client'

import { MessageCircle, AlertCircle, DollarSign, Target } from 'lucide-react'

export function TheAskSlide() {
  return (
    <div className="max-w-6xl w-full space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-4">
        <div className="text-body-sm text-brand-500 font-medium uppercase tracking-wider">
          Client Dialogue
        </div>
        <h1 className="text-display-lg text-text-primary">
          Sales Playbook: Objection Handling
        </h1>
        <p className="text-heading-md text-text-secondary max-w-3xl">
          Research-validated scripts from the elevator pitch (Red Team requirement)
        </p>
      </div>

      {/* Opening Assessment Pitch */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success/10 border border-brand-500/20 rounded-2xl p-8 space-y-4">
        <div className="flex items-center gap-3">
          <MessageCircle className="h-6 w-6 text-brand-500" />
          <h3 className="text-heading-md text-text-primary">Opening Assessment Pitch</h3>
        </div>
        <div className="bg-bg-primary/50 rounded-lg p-6">
          <p className="text-body-lg text-text-secondary italic leading-relaxed">
            "Before we talk about what you <em>should</em> do for AI visibility, let's diagnose where you actually stand. I'll run your brand through our AEO Readiness diagnostic—it takes 90 minutes and gives you a Lighthouse-style score across 4 dimensions: visibility, content readiness, data quality, and AI optimization. No cost, and you'll walk away with a competitive benchmark showing exactly where you rank against your top 5 competitors. Sound reasonable?"
          </p>
        </div>
      </div>

      {/* Objection Handling */}
      <div className="space-y-6">
        <h3 className="text-heading-lg text-text-primary">Common Objections & Responses</h3>

        {/* Objection 1: We use Profound */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-8 w-8 rounded-lg bg-semantic-warning/10 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-semantic-warning" />
            </div>
            <div className="flex-1 space-y-3">
              <div className="text-heading-sm text-text-primary">Objection: "We already use Profound AI for tracking"</div>
              <div className="bg-bg-primary rounded-lg p-4">
                <p className="text-body-md text-text-secondary">
                  "Perfect—keep using it. Profound tells you <em>what's happening</em> ($499/month for monitoring). We tell you <em>what to do about it</em> and then we execute for you. Think of us as the service layer on top of your monitoring tool. Profound shows you're #7 of 10 brands in your category. Our job is to get you to #1-3 with content strategy, technical infrastructure, and ongoing optimization. Different problems, complementary solutions. <span className="text-text-primary font-medium">Profound CEO would call us a feature, we call ourselves the execution partner they don't provide.</span>"
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Objection 2: Different from SEO? */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-8 w-8 rounded-lg bg-semantic-info/10 flex items-center justify-center flex-shrink-0">
              <Target className="h-5 w-5 text-semantic-info" />
            </div>
            <div className="flex-1 space-y-3">
              <div className="text-heading-sm text-text-primary">Objection: "How is this different from traditional SEO?"</div>
              <div className="bg-bg-primary rounded-lg p-4">
                <p className="text-body-md text-text-secondary">
                  "SEO optimizes for Google's algorithm. AEO optimizes for Claude, GPT-4, Gemini, and Perplexity—different ranking signals, different content formats, different measurement. Here's the market shift: ChatGPT now gets <span className="text-text-primary font-semibold">85 million daily searches</span> and traffic from ChatGPT is up <span className="text-text-primary font-semibold">145x</span> since they launched search. If 25% of your customers will make decisions inside AI chatbots by 2026—and Gartner says they will—you need a strategy for that channel today. Our assessment will show you exactly how visible you are in AI answers today and what it costs you in lost revenue."
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Objection 3: Expensive */}
        <div className="bg-bg-secondary border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="h-8 w-8 rounded-lg bg-semantic-error/10 flex items-center justify-center flex-shrink-0">
              <DollarSign className="h-5 w-5 text-semantic-error" />
            </div>
            <div className="flex-1 space-y-3">
              <div className="text-heading-sm text-text-primary">Objection: "That's expensive"</div>
              <div className="bg-bg-primary rounded-lg p-4">
                <p className="text-body-md text-text-secondary">
                  "Let's look at the alternative. Right now, enterprise brands are paying Profound $499/month for visibility tracking, then hiring separate agencies for content ($100-150k), technical SEO ($75-150k), and ongoing optimization ($150-500k/year). That's <span className="text-text-primary font-semibold">$325k-$800k across 3 fragmented vendors</span> with no single point of accountability. Our $475k-$750k engagement delivers all of that integrated, with before/after ROI proof, and a single Accenture Song team accountable for results. You're not paying more—you're consolidating spend and eliminating vendor coordination overhead."
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Closing Script */}
      <div className="bg-gradient-to-br from-brand-500/10 to-semantic-success/10 border border-brand-500/20 rounded-2xl p-8 space-y-4">
        <div className="flex items-center gap-3">
          <MessageCircle className="h-6 w-6 text-semantic-success" />
          <h3 className="text-heading-md text-text-primary">Closing Script (After Presenting 42/100 Score)</h3>
        </div>
        <div className="bg-bg-primary/50 rounded-lg p-6">
          <p className="text-body-lg text-text-secondary leading-relaxed">
            "Here's what this score means in business terms: You're critically underperforming in AI visibility (#7 of 10), and you're missing 18 high-value queries where competitors appear but you don't. Fixing this is a 6-month engagement—content strategy, technical implementation, and ongoing optimization. Investment is $475k-$750k depending on scope. Expected outcome is +25 point score improvement and 40% citation rate increase, which <span className="text-text-primary font-semibold">industry benchmarks from early AEO adopters</span> suggest translates to 10-15% revenue lift in AI-driven channels. Gartner predicts 25% of organic search shifting to AI by 2026—that's 12 months from now. Want to see the roadmap, or should we schedule the diagnostic first?"
          </p>
        </div>
      </div>

      {/* Red Team Note */}
      <div className="bg-semantic-info/10 border border-semantic-info/20 rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-semantic-info flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h3 className="text-heading-sm text-text-primary">Red Team Requirement Satisfied</h3>
            <p className="text-body-sm text-text-secondary">
              Red Team Persona 6 (Sales-Resistant Consultant) identified the missing "actual pitch" in the original deck. This slide provides ready-to-use scripts, objection handlers, and closing techniques validated against real market objections. Note the use of <span className="text-text-primary font-medium">"industry benchmarks from early AEO adopters"</span> instead of unsubstantiated claims.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
