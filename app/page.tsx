export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-24">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-display-lg sm:text-display-xl font-display mb-6 bg-gradient-to-r from-brand-500 to-brand-600 bg-clip-text text-transparent">
            AEO/GEO Query Discovery
          </h1>
          <p className="text-body-lg sm:text-heading-sm text-muted-foreground mb-8 sm:mb-12">
            Uncover how potential clients search for solutions before they know
            your brand exists.
          </p>

          <div className="rounded-xl border border-border bg-card p-6 sm:p-8 mb-8 sm:mb-12">
            <h2 className="text-heading-md sm:text-heading-lg mb-4">
              The Challenge
            </h2>
            <p className="text-body-md text-muted-foreground leading-relaxed mb-4">
              Traditional SEO focuses on clicks. But in the AI era, users get
              answers directly from ChatGPT, Gemini, and Perplexity.{' '}
              <strong className="text-foreground">34.5% fewer clicks</strong> when AI summaries appear.
            </p>
            <p className="text-body-md text-muted-foreground leading-relaxed">
              The new game: <strong className="text-foreground">Answer Engine Optimization (AEO)</strong>{' '}
              and <strong className="text-foreground">Generative Engine Optimization (GEO)</strong> - ensure
              your brand is cited in AI-generated answers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div className="rounded-lg border border-border bg-card p-6 hover:border-brand-500/50 transition-all">
              <h3 className="text-heading-sm mb-3">
                Query Generation
              </h3>
              <p className="text-body-sm text-muted-foreground">
                Generate unbranded, problem-focused queries across stakeholder
                personas (CTO, CFO, HR Director)
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card p-6 hover:border-brand-500/50 transition-all">
              <h3 className="text-heading-sm mb-3">
                Multi-LLM Testing
              </h3>
              <p className="text-body-sm text-muted-foreground">
                Execute queries across Claude, Gemini, GPT-4, and Perplexity to
                capture citations
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card p-6 hover:border-brand-500/50 transition-all">
              <h3 className="text-heading-sm mb-3">
                LLM Evaluation
              </h3>
              <p className="text-body-sm text-muted-foreground">
                Use LLM-as-a-Judge with G-Eval to assess citation quality and
                competitive presence
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card p-6 hover:border-brand-500/50 transition-all">
              <h3 className="text-heading-sm mb-3">
                Intelligence Dashboard
              </h3>
              <p className="text-body-sm text-muted-foreground">
                Visualize citation gaps, opportunities, and content strategy
                recommendations
              </p>
            </div>
          </div>

          <div className="mt-8 sm:mt-12 flex flex-col items-center gap-6">
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
              <a
                href="/dashboard/analytics"
                className="px-6 py-3 bg-brand-500 text-white rounded-lg hover:bg-brand-600 transition-all font-medium text-center shadow-lg shadow-brand-500/20"
              >
                Go to Dashboard
              </a>
              <a
                href="https://aeo-geo-docs.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 border border-border rounded-lg hover:bg-accent transition-all font-medium text-center"
              >
                View Documentation
              </a>
            </div>
            <p className="text-body-sm text-muted-foreground">
              Built with Intent-Driven Engineering
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
