import { Suspense } from 'react';
import { SubNav } from '@/components/navigation/SubNav';

const analyticsSubNav = [
  { href: '/dashboard/analytics', label: 'Overview' },
  { href: '/dashboard/analytics/queries', label: 'Queries' },
  { href: '/dashboard/analytics/citations', label: 'Citations' },
  { href: '/dashboard/analytics/competitive', label: 'Competitive' },
  { href: '/dashboard/analytics/providers', label: 'Providers' },
];

export default function AnalyticsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={<SubNavFallback />}>
        <SubNav items={analyticsSubNav} preserveQueryKeys={['period', 'compare']} />
      </Suspense>
      {children}
    </>
  );
}

function SubNavFallback() {
  return (
    <div className="h-14 w-full animate-pulse bg-[#1A1A1A]" />
  );
}

