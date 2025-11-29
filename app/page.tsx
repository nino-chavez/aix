export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden">
      {/* Vercel-style grid background */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none z-0" />

      {/* Gradient orbs */}
      <div className="fixed w-[600px] h-[600px] rounded-full blur-[100px] opacity-15 pointer-events-none z-0 bg-gradient-to-br from-blue-500 to-purple-600 -top-[300px] -right-[200px]" />
      <div className="fixed w-[600px] h-[600px] rounded-full blur-[100px] opacity-15 pointer-events-none z-0 bg-gradient-to-br from-pink-500 to-purple-600 -bottom-[300px] -left-[200px]" />

      <main className="relative z-10 max-w-[min(1400px,90vw)] mx-auto px-6 sm:px-12 lg:px-20 py-24 sm:py-32">
        {/* Header */}
        <header className="mb-16">
          <div className="inline-block mb-12 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-sm font-medium tracking-wide text-white/90">
            SIGNAL X STUDIO
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight bg-gradient-to-b from-white to-white/70 bg-clip-text text-transparent">
            AIX
          </h1>
          <p className="text-2xl sm:text-3xl text-white/70 font-normal max-w-2xl">
            Internal platform for consultants to deliver AEO Readiness assessments and drive $475k-$1.45M client engagements.
          </p>
        </header>

        {/* Challenge Section */}
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-8 sm:p-12 mb-12">
          <h2 className="text-2xl sm:text-3xl font-semibold mb-6">
            The Challenge
          </h2>
          <p className="text-lg text-white/70 leading-relaxed mb-4">
            Traditional SEO focuses on clicks. But in the AI era, users get
            answers directly from ChatGPT, Gemini, and Perplexity.{' '}
            <strong className="text-white">34.5% fewer clicks</strong> when AI summaries appear.
          </p>
          <p className="text-lg text-white/70 leading-relaxed">
            The new game: <strong className="text-white">Answer Engine Optimization (AEO)</strong>{' '}
            and <strong className="text-white">Generative Engine Optimization (GEO)</strong> - ensure
            your brand is cited in AI-generated answers.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-16">
          {[
            {
              title: 'AEO Readiness Score (0-100)',
              description: 'Calculate client scores across 4 weighted dimensions: Visibility 30%, Content 25%, Data Quality 25%, AI Opt 20%',
            },
            {
              title: 'Multi-LLM Assessment Engine',
              description: 'Run client assessments across Claude, GPT-4, Gemini, and Perplexity to measure AI visibility',
            },
            {
              title: 'Competitive Benchmarking',
              description: 'Rank clients against competitors (#X of N) and identify $100k-$300k service opportunities',
            },
            {
              title: 'White-Label Reporting',
              description: 'Generate consultant-branded PDF reports to present AEO Readiness assessments to clients',
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-8 transition-all duration-300 hover:bg-white/[0.05] hover:border-white/20 hover:-translate-y-1 group"
            >
              <div className="relative">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <h3 className="text-xl font-semibold mb-3">
                  {feature.title}
                </h3>
                <p className="text-base text-white/70 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA Section */}
        <div className="flex flex-col items-center gap-8 mt-24">
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <a
              href="/login"
              className="inline-flex items-center justify-center px-8 py-4 bg-white/10 border border-white/20 rounded-lg text-white/95 font-medium transition-all duration-200 hover:bg-white/15 hover:border-white/30 hover:-translate-y-0.5"
            >
              Consultant Login
              <svg className="w-4 h-4 ml-2" viewBox="0 0 16 16" fill="none">
                <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
            <a
              href="https://aix.signalx.studio/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-8 py-4 border border-white/10 rounded-lg text-white/70 font-medium transition-all duration-200 hover:text-white/90 hover:border-white/20"
            >
              <svg className="w-4 h-4 mr-2" viewBox="0 0 16 16" fill="none">
                <path d="M4 2h8a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M6 6h4M6 9h4M6 12h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Documentation
            </a>
          </div>
          <p className="text-sm text-white/40">
            Part of the <a href="https://signalx.studio#ix-suite" className="text-white/50 hover:text-white/70 transition-colors">IX Suite</a> by Signal X Studio
          </p>
        </div>
      </main>
    </div>
  );
}
