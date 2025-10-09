export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <main className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            AEO/GEO Query Discovery
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Uncover how potential clients search for solutions before they know
            your brand exists.
          </p>

          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-semibold text-gray-800 mb-4">
              The Challenge
            </h2>
            <p className="text-gray-700 leading-relaxed mb-4">
              Traditional SEO focuses on clicks. But in the AI era, users get
              answers directly from ChatGPT, Gemini, and Perplexity.{' '}
              <strong>34.5% fewer clicks</strong> when AI summaries appear.
            </p>
            <p className="text-gray-700 leading-relaxed">
              The new game: <strong>Answer Engine Optimization (AEO)</strong>{' '}
              and <strong>Generative Engine Optimization (GEO)</strong> - ensure
              your brand is cited in AI-generated answers.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Query Generation
              </h3>
              <p className="text-gray-600">
                Generate unbranded, problem-focused queries across stakeholder
                personas (CTO, CFO, HR Director)
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Multi-LLM Testing
              </h3>
              <p className="text-gray-600">
                Execute queries across Claude, Gemini, GPT-4, and Perplexity to
                capture citations
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                LLM Evaluation
              </h3>
              <p className="text-gray-600">
                Use LLM-as-a-Judge with G-Eval to assess citation quality and
                competitive presence
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Intelligence Dashboard
              </h3>
              <p className="text-gray-600">
                Visualize citation gaps, opportunities, and content strategy
                recommendations
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center gap-6">
            <div className="flex gap-4">
              <a
                href="/dashboard/analytics"
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Go to Dashboard
              </a>
              <a
                href="https://aeo-geo-docs.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                View Documentation
              </a>
            </div>
            <p className="text-sm text-gray-500">
              Built with Intent-Driven Engineering
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
