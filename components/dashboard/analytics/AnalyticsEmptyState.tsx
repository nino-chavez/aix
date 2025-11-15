/**
 * AnalyticsEmptyState component
 * Reusable empty state for analytics pages with SVG icons and action buttons
 */

'use client';

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AnalyticsEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  primaryAction?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  secondaryAction?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  features?: Array<{
    icon: LucideIcon;
    title: string;
    description: string;
  }>;
  link?: {
    label: string;
    href: string;
  };
}

export function AnalyticsEmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  features,
  link,
}: AnalyticsEmptyStateProps) {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 text-center backdrop-blur-sm">
      <div className="max-w-md mx-auto">
        {/* Icon */}
        <div className="mb-4 inline-flex rounded-full bg-[#5B7CFF]/30 p-6">
          <Icon className="h-12 w-12 text-[#5B7CFF]" />
        </div>

        {/* Title */}
        <h2 className="text-xl font-semibold text-white mb-2">{title}</h2>

        {/* Description */}
        <p className="text-sm text-[#D1D5DB] mb-8">{description}</p>

        {/* Features List */}
        {features && features.length > 0 && (
          <div className="space-y-4 text-left mb-8">
            {features.map((feature, index) => {
              const FeatureIcon = feature.icon;
              return (
                <div key={index} className="flex gap-3">
                  <div className="flex-shrink-0">
                    <FeatureIcon className="h-5 w-5 text-green-500 mt-0.5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      {feature.title}
                    </h4>
                    <p className="text-xs text-[#D1D5DB] mt-0.5">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Actions */}
        {(primaryAction || secondaryAction) && (
          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
            {primaryAction && (
              <>
                {primaryAction.href ? (
                  <Link href={primaryAction.href}>
                    <Button size="lg" className="w-full sm:w-auto">
                      {primaryAction.label}
                    </Button>
                  </Link>
                ) : (
                  <Button size="lg" onClick={primaryAction.onClick} className="w-full sm:w-auto">
                    {primaryAction.label}
                  </Button>
                )}
              </>
            )}
            {secondaryAction && (
              <>
                {secondaryAction.href ? (
                  <Link href={secondaryAction.href}>
                    <Button size="lg" variant="outline" className="w-full sm:w-auto">
                      {secondaryAction.label}
                    </Button>
                  </Link>
                ) : (
                  <Button size="lg" variant="outline" onClick={secondaryAction.onClick} className="w-full sm:w-auto">
                    {secondaryAction.label}
                  </Button>
                )}
              </>
            )}
          </div>
        )}

        {/* Link */}
        {link && (
          <Link
            href={link.href}
            className="text-sm text-[#5B7CFF] hover:text-[#4A6EE8] underline"
          >
            {link.label}
          </Link>
        )}
      </div>
    </div>
  );
}

