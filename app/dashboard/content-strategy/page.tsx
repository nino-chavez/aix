/**
 * Content Strategy Hub Page
 * Central hub for content strategy tools and analytics
 */

import Link from 'next/link';
import {
  Target,
  TrendingUp,
  Hash,
  ArrowRight,
  Lightbulb,
  FileText,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';

export const metadata = {
  title: 'Content Strategy | AIQ',
  description: 'Content strategy, gap analysis, and performance tracking',
};

const contentTools = [
  {
    id: 'gaps',
    icon: Target,
    title: 'Content Gaps',
    description: 'Identify high-value content opportunities where competitors cite but you don\'t',
    href: '/dashboard/content-strategy/gaps',
    color: 'from-red-500/20 to-orange-600/20',
    iconColor: 'text-red-400',
    features: ['Opportunity scoring', 'Difficulty analysis', 'Content type suggestions'],
  },
  {
    id: 'performance',
    icon: TrendingUp,
    title: 'Content Performance',
    description: 'Track citation performance and content effectiveness across queries',
    href: '/dashboard/content-strategy/performance',
    color: 'from-green-500/20 to-emerald-600/20',
    iconColor: 'text-green-400',
    features: ['Citation metrics', 'Trend analysis', 'Performance benchmarks'],
  },
  {
    id: 'topics',
    icon: Hash,
    title: 'Topic Clustering',
    description: 'Discover topic patterns and content themes from query analysis',
    href: '/dashboard/content-strategy/topics',
    color: 'from-purple-500/20 to-pink-600/20',
    iconColor: 'text-purple-400',
    features: ['Topic discovery', 'Cluster analysis', 'Content mapping'],
  },
];

export default function ContentStrategyPage() {
  return (
    <div className="space-y-6 py-6">
      {/* Breadcrumbs */}
      <Breadcrumbs items={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Content Strategy' }
      ]} />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Content Strategy</h1>
        <p className="mt-2 text-sm text-white/70">
          Discover content opportunities, analyze performance, and optimize your AI visibility strategy
        </p>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {contentTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.id}
              href={tool.href}
              className="group"
            >
              <div className={`bg-gradient-to-br ${tool.color} border border-white/10 rounded-xl p-6 backdrop-blur-sm hover:border-white/30 transition-all h-full flex flex-col`}>
                {/* Icon */}
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-white/10 mb-4">
                  <Icon className={`h-6 w-6 ${tool.iconColor}`} />
                </div>

                {/* Content */}
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-white/60 mb-4">
                    {tool.description}
                  </p>

                  {/* Features */}
                  <ul className="space-y-1 mb-4">
                    {tool.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-xs text-white/50">
                        <svg className="h-3 w-3 text-white/40" fill="currentColor" viewBox="0 0 8 8">
                          <circle cx="4" cy="4" r="2" />
                        </svg>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Arrow */}
                <div className="flex items-center text-white/70 text-sm group-hover:text-white transition-colors mt-auto">
                  <span>Explore</span>
                  <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Workflow Guide */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
        <h3 className="text-lg font-semibold text-white mb-4">Content Strategy Workflow</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex gap-3">
            <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-500/20 text-blue-400 font-semibold text-sm flex-shrink-0">
              1
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-1">Identify Gaps</h4>
              <p className="text-xs text-white/60">
                Find high-value content opportunities where competitors are cited but you're not
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex items-center justify-center h-8 w-8 rounded-full bg-purple-500/20 text-purple-400 font-semibold text-sm flex-shrink-0">
              2
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-1">Analyze Topics</h4>
              <p className="text-xs text-white/60">
                Discover topic clusters and content themes to guide your strategy
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex items-center justify-center h-8 w-8 rounded-full bg-green-500/20 text-green-400 font-semibold text-sm flex-shrink-0">
              3
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white mb-1">Track Performance</h4>
              <p className="text-xs text-white/60">
                Monitor content effectiveness and citation improvements over time
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/dashboard/content-opportunities"
          className="group bg-white/[0.03] border border-white/10 rounded-xl p-4 backdrop-blur-sm hover:bg-white/[0.05] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Lightbulb className="h-5 w-5 text-yellow-400 flex-shrink-0" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-white">Content Opportunities</h4>
              <p className="text-xs text-white/60">View prioritized list of content to create</p>
            </div>
            <ArrowRight className="h-4 w-4 text-white/40 group-hover:text-white/70 group-hover:translate-x-1 transition-all" />
          </div>
        </Link>

        <Link
          href="/dashboard/library"
          className="group bg-white/[0.03] border border-white/10 rounded-xl p-4 backdrop-blur-sm hover:bg-white/[0.05] transition-colors"
        >
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-blue-400 flex-shrink-0" />
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-white">Content Library</h4>
              <p className="text-xs text-white/60">Access your content assets and briefs</p>
            </div>
            <ArrowRight className="h-4 w-4 text-white/40 group-hover:text-white/70 group-hover:translate-x-1 transition-all" />
          </div>
        </Link>
      </div>
    </div>
  );
}
