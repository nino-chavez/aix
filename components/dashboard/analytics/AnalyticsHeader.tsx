/**
 * AnalyticsHeader component
 * Page header with export functionality
 */

'use client';

export function AnalyticsHeader() {
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">
        Citation Analytics
      </h1>
      <p className="text-zinc-300 mt-2 leading-relaxed">
        Analyze citation patterns across LLM providers and identify top
        domains
      </p>
    </div>
  );
}
