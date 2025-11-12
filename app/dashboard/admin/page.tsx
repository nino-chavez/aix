/**
 * Admin Hub Page
 * Central hub for administrative tools and analytics
 */

import Link from 'next/link';
import {
  DollarSign,
  TrendingUp,
  ArrowRight,
  BarChart3,
  Users,
  Shield,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';

export const metadata = {
  title: 'Admin | AIQ',
  description: 'Administrative tools and cost management',
};

const adminTools = [
  {
    id: 'costs',
    icon: DollarSign,
    title: 'Cost Analysis',
    description: 'Deep dive into LLM API costs, usage patterns, and spending trends',
    href: '/dashboard/admin/costs',
    color: 'from-yellow-500/20 to-orange-600/20',
    iconColor: 'text-yellow-400',
    features: ['Cost breakdown by provider', 'Usage analytics', 'Spending forecasts'],
  },
  {
    id: 'budgets',
    icon: TrendingUp,
    title: 'Budget Management',
    description: 'Configure spending limits, alerts, and cost optimization rules',
    href: '/dashboard/admin/budgets',
    color: 'from-green-500/20 to-emerald-600/20',
    iconColor: 'text-green-400',
    features: ['Budget allocation', 'Cost alerts', 'Spend limits'],
  },
];

export default function AdminPage() {
  return (
    <div className="space-y-6 py-6">
      {/* Breadcrumbs */}
      <Breadcrumbs items={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Admin' }
      ]} />

      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-red-500/20 flex-shrink-0">
          <Shield className="h-6 w-6 text-red-400" />
        </div>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-white">Admin</h1>
          <p className="mt-2 text-sm text-white/70">
            Administrative tools for cost management, analytics, and system configuration
          </p>
        </div>
      </div>

      {/* Admin Tools Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {adminTools.map((tool) => {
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
                  <span>View Details</span>
                  <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Admin Dashboard Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="h-5 w-5 text-blue-400" />
            <h4 className="text-sm font-semibold text-white">System Analytics</h4>
          </div>
          <p className="text-xs text-white/60">
            Monitor platform usage, performance metrics, and system health
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-2">
            <Users className="h-5 w-5 text-purple-400" />
            <h4 className="text-sm font-semibold text-white">User Management</h4>
          </div>
          <p className="text-xs text-white/60">
            Manage team members, roles, and access across all organizations
          </p>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-2">
            <Shield className="h-5 w-5 text-red-400" />
            <h4 className="text-sm font-semibold text-white">Security</h4>
          </div>
          <p className="text-xs text-white/60">
            Review security logs, audit trails, and access patterns
          </p>
        </div>
      </div>

      {/* Help Section */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-6 backdrop-blur-sm">
        <div className="flex items-start gap-4">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-amber-500/20 flex-shrink-0">
            <svg className="h-5 w-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-base font-semibold text-amber-300 mb-2">
              Admin Access Required
            </h3>
            <p className="text-sm text-amber-200/80 mb-4">
              These tools are only accessible to users with admin role. Manage API costs carefully to avoid unexpected charges.
            </p>
            <div className="flex flex-wrap gap-4 text-xs">
              <a
                href="https://docs.aiq.com/admin"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-amber-300 hover:text-amber-200 transition-colors"
              >
                <span>Admin Documentation</span>
                <ArrowRight className="h-3 w-3" />
              </a>
              <Link
                href="/dashboard/settings/team"
                className="inline-flex items-center gap-2 text-amber-300 hover:text-amber-200 transition-colors"
              >
                <span>Manage Team Roles</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
