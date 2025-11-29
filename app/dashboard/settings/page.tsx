/**
 * Settings Hub Page
 * Navigation center for all settings sections
 */

import Link from 'next/link';
import {
  Building2,
  Users,
  Key,
  DollarSign,
  Sliders,
  FileText,
  Eye,
  ArrowRight,
  Search,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';

export const metadata = {
  title: 'Settings | AIQ',
  description: 'Configure your AIQ organization settings',
};

const settingsSections = [
  {
    id: 'organization',
    icon: Building2,
    title: 'Organization',
    description: 'Manage organization name, domain, and general settings',
    href: '/dashboard/settings/organization',
    color: 'from-blue-500/20 to-cyan-600/20',
    iconColor: 'text-blue-400',
  },
  {
    id: 'team',
    icon: Users,
    title: 'Team',
    description: 'Manage team members, roles, and permissions',
    href: '/dashboard/settings/team',
    color: 'from-purple-500/20 to-pink-600/20',
    iconColor: 'text-purple-400',
  },
  {
    id: 'api-keys',
    icon: Key,
    title: 'API Keys',
    description: 'Configure LLM provider API keys and credentials',
    href: '/dashboard/settings/api-keys',
    color: 'from-green-500/20 to-emerald-600/20',
    iconColor: 'text-green-400',
  },
  {
    id: 'budgets',
    icon: DollarSign,
    title: 'Budgets',
    description: 'Set spending limits and cost management rules',
    href: '/dashboard/settings/budgets',
    color: 'from-yellow-500/20 to-orange-600/20',
    iconColor: 'text-yellow-400',
  },
  {
    id: 'models',
    icon: Sliders,
    title: 'Model Configuration',
    description: 'Configure LLM models, providers, and default settings',
    href: '/dashboard/settings/models',
    color: 'from-indigo-500/20 to-blue-600/20',
    iconColor: 'text-indigo-400',
  },
  {
    id: 'reports',
    icon: FileText,
    title: 'Scheduled Reports',
    description: 'Manage automated report generation and delivery',
    href: '/dashboard/settings/reports',
    color: 'from-pink-500/20 to-rose-600/20',
    iconColor: 'text-pink-400',
  },
  {
    id: 'views',
    icon: Eye,
    title: 'Saved Views',
    description: 'Manage your saved dashboard views and filters',
    href: '/dashboard/settings/views',
    color: 'from-teal-500/20 to-cyan-600/20',
    iconColor: 'text-teal-400',
  },
  {
    id: 'search-console',
    icon: Search,
    title: 'Search Console',
    description: 'Connect Google Search Console to fetch search query data',
    href: '/dashboard/settings/search-console',
    color: 'from-amber-500/20 to-orange-600/20',
    iconColor: 'text-amber-400',
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6 py-6">
      {/* Breadcrumbs */}
      <Breadcrumbs items={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Settings' }
      ]} />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Settings</h1>
        <p className="mt-2 text-sm text-white/70">
          Configure your AIQ organization, team, integrations, and preferences
        </p>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {settingsSections.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.id}
              href={section.href}
              className="group"
            >
              <div className={`bg-gradient-to-br ${section.color} border border-white/10 rounded-xl p-6 backdrop-blur-sm hover:border-white/30 transition-all h-full flex flex-col`}>
                {/* Icon */}
                <div className={`flex items-center justify-center h-12 w-12 rounded-lg bg-white/10 mb-4`}>
                  <Icon className={`h-6 w-6 ${section.iconColor}`} />
                </div>

                {/* Content */}
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-2">
                    {section.title}
                  </h3>
                  <p className="text-sm text-white/60">
                    {section.description}
                  </p>
                </div>

                {/* Arrow */}
                <div className="flex items-center text-white/70 text-sm group-hover:text-white transition-colors mt-4">
                  <span>Configure</span>
                  <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Help Section */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
        <div className="flex items-start gap-4">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-blue-500/20 flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-base font-semibold text-white mb-2">
              Need Help with Settings?
            </h3>
            <p className="text-sm text-white/60 mb-4">
              Check out our comprehensive settings documentation for detailed guides on configuring your AIQ organization.
            </p>
            <a
              href="/docs/settings"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
            >
              <span>View Settings Documentation</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4 backdrop-blur-sm">
          <h4 className="text-sm font-semibold text-white mb-1">Organization</h4>
          <p className="text-xs text-white/60">Configure organization details and branding</p>
        </div>
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4 backdrop-blur-sm">
          <h4 className="text-sm font-semibold text-white mb-1">Integrations</h4>
          <p className="text-xs text-white/60">Connect LLM providers and external services</p>
        </div>
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4 backdrop-blur-sm">
          <h4 className="text-sm font-semibold text-white mb-1">Access Control</h4>
          <p className="text-xs text-white/60">Manage team roles and permissions</p>
        </div>
      </div>
    </div>
  );
}
