/**
 * Query Generation Page
 * AI-powered generation of realistic consumer queries
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { QueryGeneratorForm } from '@/components/dashboard/generate/QueryGeneratorForm';
import { Lightbulb, Zap, Target } from 'lucide-react';

export const metadata = {
  title: 'Generate Queries | AIQ',
  description: 'AI-powered generation of realistic consumer queries for testing',
};

export default async function GenerateQueriesPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Generate Queries</h1>
        <p className="text-white/70 mt-2">
          Use AI to generate realistic consumer queries for systematic LLM testing
        </p>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="h-5 w-5 text-yellow-400" />
            <h3 className="text-sm font-semibold text-white">AI-Powered</h3>
          </div>
          <p className="text-xs text-white/60">
            Claude generates realistic queries based on consumer search patterns, buyer journey
            stages, and personas.
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Target className="h-5 w-5 text-blue-400" />
            <h3 className="text-sm font-semibold text-white">Industry-Specific</h3>
          </div>
          <p className="text-xs text-white/60">
            Queries tailored to your industry (home improvement, SaaS, e-commerce, etc.) with
            relevant terminology and context.
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-5 w-5 text-green-400" />
            <h3 className="text-sm font-semibold text-white">Systematic Testing</h3>
          </div>
          <p className="text-xs text-white/60">
            Generate 20-100 queries at once, save as query sets, and execute batch tests to
            identify citation patterns.
          </p>
        </div>
      </div>

      {/* Generator Form */}
      <QueryGeneratorForm />

      {/* How It Works */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 backdrop-blur-sm">
        <h2 className="text-xl font-semibold text-white mb-2">How Query Generation Works</h2>
        <p className="text-sm text-white/60 mb-6">Understanding the AI-powered query generation process</p>

        <div className="space-y-6">
          <div>
            <h4 className="font-semibold text-sm mb-2 text-white">1. Industry & Focus</h4>
            <p className="text-xs text-white/60">
              Specify your industry (e.g., &ldquo;home improvement&rdquo;) and optional focus area (e.g., &ldquo;DIY
              plumbing repairs&rdquo;). The AI uses this context to generate relevant queries.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-2 text-white">2. Personas & Journey Stages</h4>
            <p className="text-xs text-white/60">
              Select target personas (consumer, professional, beginner) and buyer journey stages
              (awareness, consideration, decision). Queries are distributed across these dimensions.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-2 text-white">3. AI Generation</h4>
            <p className="text-xs text-white/60">
              Claude analyzes real consumer search patterns and generates natural, conversational
              queries that people actually ask AI assistants.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-2 text-white">4. Save & Execute</h4>
            <p className="text-xs text-white/60">
              Save generated queries as a query set in your library. Execute them as a batch to
              test across multiple LLM providers and analyze citation patterns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
