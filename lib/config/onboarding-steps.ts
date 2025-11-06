export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  targetElement?: string; // CSS selector for spotlight
  targetRoute?: string;   // Route to navigate to
  action?: {
    label: string;
    type: 'navigate' | 'demo' | 'skip';
    value?: string;
  };
  position: 'top' | 'bottom' | 'left' | 'right' | 'center';
  order: number;
  skippable: boolean;
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to AIQ',
    description: 'Track how your brand appears in AI-generated answers across multiple LLMs.',
    targetRoute: '/dashboard',
    position: 'center',
    order: 1,
    skippable: false,
  },
  {
    id: 'api-keys',
    title: 'Configure API Keys',
    description: 'Add your LLM provider API keys to start querying AI models.',
    targetRoute: '/dashboard/settings/api-keys',
    targetElement: '[data-onboarding="api-keys"]',
    action: {
      label: 'Add API Keys',
      type: 'navigate',
      value: '/dashboard/settings/api-keys',
    },
    position: 'bottom',
    order: 2,
    skippable: true,
  },
  {
    id: 'first-query',
    title: 'Execute Your First Query',
    description: 'Run a query across multiple AI models to see how they respond.',
    targetRoute: '/dashboard/execute',
    targetElement: '[data-onboarding="query-input"]',
    action: {
      label: 'Try an Example',
      type: 'demo',
      value: 'example-query',
    },
    position: 'bottom',
    order: 3,
    skippable: false,
  },
  {
    id: 'view-results',
    title: 'Analyze Results',
    description: 'View detailed responses and citations from each AI model.',
    targetRoute: '/dashboard/analytics/queries',
    targetElement: '[data-onboarding="query-list"]',
    position: 'top',
    order: 4,
    skippable: false,
  },
  {
    id: 'export-share',
    title: 'Export & Share',
    description: 'Export results to CSV/JSON or generate shareable links for clients.',
    targetElement: '[data-onboarding="export-button"]',
    position: 'left',
    order: 5,
    skippable: true,
  },
  {
    id: 'scheduled-queries',
    title: 'Automate with Schedules',
    description: 'Set up recurring queries to monitor your brand visibility over time.',
    targetRoute: '/dashboard/schedules',
    targetElement: '[data-onboarding="schedules"]',
    action: {
      label: 'Create Schedule',
      type: 'navigate',
      value: '/dashboard/schedules/new',
    },
    position: 'right',
    order: 6,
    skippable: true,
  },
  {
    id: 'complete',
    title: "You're All Set!",
    description: "You've completed the onboarding tour. Explore AIQ and track your brand's AI visibility.",
    position: 'center',
    order: 7,
    skippable: false,
  },
];

