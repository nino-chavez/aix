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
  title: 'Generate Queries | AEO GEO Analytics',
  description: 'AI-powered generation of realistic consumer queries for testing',
};

export default async function GenerateQueriesPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Generate Queries</h1>
        <p className="text-muted-foreground mt-2">
          Use AI to generate realistic consumer queries for systematic LLM testing
        </p>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-yellow-500" />
              AI-Powered
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Claude generates realistic queries based on consumer search patterns, buyer journey
              stages, and personas.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-500" />
              Industry-Specific
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Queries tailored to your industry (home improvement, SaaS, e-commerce, etc.) with
              relevant terminology and context.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Zap className="h-4 w-4 text-green-500" />
              Systematic Testing
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Generate 20-100 queries at once, save as query sets, and execute batch tests to
              identify citation patterns.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Generator Form */}
      <QueryGeneratorForm />

      {/* How It Works */}
      <Card>
        <CardHeader>
          <CardTitle>How Query Generation Works</CardTitle>
          <CardDescription>Understanding the AI-powered query generation process</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-medium text-sm mb-2">1. Industry & Focus</h4>
            <p className="text-xs text-muted-foreground">
              Specify your industry (e.g., &ldquo;home improvement&rdquo;) and optional focus area (e.g., &ldquo;DIY
              plumbing repairs&rdquo;). The AI uses this context to generate relevant queries.
            </p>
          </div>

          <div>
            <h4 className="font-medium text-sm mb-2">2. Personas & Journey Stages</h4>
            <p className="text-xs text-muted-foreground">
              Select target personas (consumer, professional, beginner) and buyer journey stages
              (awareness, consideration, decision). Queries are distributed across these dimensions.
            </p>
          </div>

          <div>
            <h4 className="font-medium text-sm mb-2">3. AI Generation</h4>
            <p className="text-xs text-muted-foreground">
              Claude analyzes real consumer search patterns and generates natural, conversational
              queries that people actually ask AI assistants.
            </p>
          </div>

          <div>
            <h4 className="font-medium text-sm mb-2">4. Save & Execute</h4>
            <p className="text-xs text-muted-foreground">
              Save generated queries as a query set in your library. Execute them as a batch to
              test across multiple LLM providers and analyze citation patterns.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
