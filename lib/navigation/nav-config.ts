/**
 * Navigation Configuration
 * Centralized navigation structure for AIQ application
 */

import {
  Home,
  BarChart3,
  Play,
  Sparkles,
  Target,
  Lightbulb,
  Library,
  FileEdit,
  Brain,
  Calendar,
  Server,
  Activity,
  Building2,
  Settings,
  Shield,
  Users,
  Key,
  DollarSign,
  Sliders,
  FileText,
  Eye,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

export type UserRole = 'admin' | 'editor' | 'analyst' | 'viewer';

export interface NavSubItem {
  label: string;
  href: string;
  badge?: number | string;
}

export interface NavItem {
  label: string;
  icon?: LucideIcon;
  href: string;
  subitems?: NavSubItem[];
  badge?: number | string;
  external?: boolean;
}

export interface NavSection {
  id: string;
  label: string;
  icon?: LucideIcon;
  href?: string;
  items?: NavItem[];
  roleRequired?: UserRole[];
  badge?: number | string;
  collapsible?: boolean;
}

export const navigationConfig: NavSection[] = [
  // Home
  {
    id: 'home',
    label: 'Dashboard',
    icon: Home,
    href: '/dashboard',
    collapsible: false,
  },

  // Core Workflow
  {
    id: 'workflow',
    label: 'WORKFLOW',
    collapsible: true,
    items: [
      {
        label: 'Generate',
        icon: Sparkles,
        href: '/dashboard/generate',
      },
      {
        label: 'Execute',
        icon: Play,
        href: '/dashboard/execute',
      },
      {
        label: 'Analytics',
        icon: BarChart3,
        href: '/dashboard/analytics',
        subitems: [
          { label: 'Overview', href: '/dashboard/analytics' },
          { label: 'Queries', href: '/dashboard/analytics/queries' },
          { label: 'Citations', href: '/dashboard/analytics/citations' },
          { label: 'Competitive', href: '/dashboard/analytics/competitive' },
          { label: 'Providers', href: '/dashboard/analytics/providers' },
        ],
      },
    ],
  },

  // Content Strategy
  {
    id: 'content',
    label: 'CONTENT',
    collapsible: true,
    items: [
      {
        label: 'Strategy',
        icon: Target,
        href: '/dashboard/content-strategy',
        subitems: [
          { label: 'Content Gaps', href: '/dashboard/content-strategy/gaps' },
          { label: 'Performance', href: '/dashboard/content-strategy/performance' },
          { label: 'Topics', href: '/dashboard/content-strategy/topics' },
        ],
      },
      {
        label: 'Opportunities',
        icon: Lightbulb,
        href: '/dashboard/content-opportunities',
      },
      {
        label: 'Library',
        icon: Library,
        href: '/dashboard/library',
      },
      {
        label: 'Briefs',
        icon: FileEdit,
        href: '/content-briefs',
      },
    ],
  },

  // Automation
  {
    id: 'automation',
    label: 'AUTOMATION',
    collapsible: true,
    items: [
      {
        label: 'Recommendations',
        icon: Brain,
        href: '/dashboard/recommendations',
      },
      {
        label: 'Prompts',
        icon: Sparkles,
        href: '/dashboard/prompts',
      },
      {
        label: 'Schedules',
        icon: Calendar,
        href: '/dashboard/schedules',
      },
      {
        label: 'Batches',
        icon: Server,
        href: '/dashboard/batches',
      },
      {
        label: 'Real-time',
        icon: Activity,
        href: '/dashboard/realtime',
      },
    ],
  },

  // Brands
  {
    id: 'brands',
    label: 'Brands',
    icon: Building2,
    href: '/dashboard/brands',
    collapsible: false,
  },

  // Settings (Secondary Nav)
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    href: '/dashboard/settings',
    collapsible: true,
    items: [
      {
        label: 'Organization',
        icon: Building2,
        href: '/dashboard/settings/organization',
      },
      {
        label: 'Team',
        icon: Users,
        href: '/dashboard/settings/team',
      },
      {
        label: 'API Keys',
        icon: Key,
        href: '/dashboard/settings/api-keys',
      },
      {
        label: 'Budgets',
        icon: DollarSign,
        href: '/dashboard/settings/budgets',
      },
      {
        label: 'Models',
        icon: Sliders,
        href: '/dashboard/settings/models',
      },
      {
        label: 'Reports',
        icon: FileText,
        href: '/dashboard/settings/reports',
      },
      {
        label: 'Saved Views',
        icon: Eye,
        href: '/dashboard/settings/views',
      },
    ],
  },

  // Admin (Role-based)
  {
    id: 'admin',
    label: 'Admin',
    icon: Shield,
    href: '/dashboard/admin',
    roleRequired: ['admin'],
    collapsible: true,
    items: [
      {
        label: 'Cost Analysis',
        icon: DollarSign,
        href: '/dashboard/admin/costs',
      },
      {
        label: 'Budget Management',
        icon: TrendingUp,
        href: '/dashboard/admin/budgets',
      },
    ],
  },
];

/**
 * Filter navigation based on user role
 */
export function filterNavigationByRole(
  sections: NavSection[],
  userRole: UserRole
): NavSection[] {
  return sections.filter((section) => {
    if (!section.roleRequired) return true;
    return section.roleRequired.includes(userRole);
  });
}

/**
 * Check if a path is active
 */
export function isPathActive(currentPath: string, itemPath: string): boolean {
  // Exact match for home
  if (itemPath === '/dashboard') {
    return currentPath === '/dashboard';
  }

  // Check if current path starts with item path
  return currentPath.startsWith(itemPath);
}

/**
 * Find active section and item
 */
export function findActiveNavItem(
  sections: NavSection[],
  currentPath: string
): {
  section: NavSection | null;
  item: NavItem | null;
  subitem: NavSubItem | null;
} {
  for (const section of sections) {
    // Check section href
    if (section.href && isPathActive(currentPath, section.href)) {
      return { section, item: null, subitem: null };
    }

    // Check items
    if (section.items) {
      for (const item of section.items) {
        // Check subitems first (more specific)
        if (item.subitems) {
          for (const subitem of item.subitems) {
            if (isPathActive(currentPath, subitem.href)) {
              return { section, item, subitem };
            }
          }
        }

        // Check item href
        if (isPathActive(currentPath, item.href)) {
          return { section, item, subitem: null };
        }
      }
    }
  }

  return { section: null, item: null, subitem: null };
}
