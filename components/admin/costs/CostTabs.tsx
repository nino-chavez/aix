'use client';

import { useState, type ReactNode } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';

interface Tab {
  id: string;
  label: string;
  icon: typeof BarChart3;
  content: ReactNode;
}

interface CostTabsProps {
  dashboardContent: ReactNode;
  forecastContent: ReactNode;
}

export function CostTabs({ dashboardContent, forecastContent }: CostTabsProps) {
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  const tabs: Tab[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: BarChart3,
      content: dashboardContent,
    },
    {
      id: 'forecast',
      label: 'Forecast',
      icon: TrendingUp,
      content: forecastContent,
    },
  ];

  const activeTabData = tabs.find((tab) => tab.id === activeTab);

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-border-subtle">
        <div className="flex gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-4 py-3 font-medium transition-colors
                  border-b-2 -mb-px
                  ${
                    isActive
                      ? 'border-primary-main text-primary-main bg-primary-surface'
                      : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-background-secondary'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="min-h-[600px]">{activeTabData?.content}</div>
    </div>
  );
}
