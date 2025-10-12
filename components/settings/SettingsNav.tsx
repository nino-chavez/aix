'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, Users, Key, DollarSign, Cpu } from 'lucide-react';

const settingsNavItems = [
  {
    name: 'Organization',
    href: '/dashboard/settings/organization',
    description: 'Manage organization profile and preferences',
    icon: Building2,
  },
  {
    name: 'Team',
    href: '/dashboard/settings/team',
    description: 'Manage team members and invitations',
    icon: Users,
  },
  {
    name: 'API Keys',
    href: '/dashboard/settings/api-keys',
    description: 'Configure LLM provider API keys',
    icon: Key,
  },
  {
    name: 'Models',
    href: '/dashboard/settings/models',
    description: 'Configure AI models per feature',
    icon: Cpu,
  },
  {
    name: 'Budgets',
    href: '/dashboard/settings/budgets',
    description: 'Set spending limits and alerts',
    icon: DollarSign,
  },
];

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
      <ul className="space-y-1">
        {settingsNavItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`
                  flex items-center gap-3 px-4 py-2 rounded-md text-sm font-medium transition-colors
                  ${
                    isActive
                      ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }
                `}
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
