import { Suspense } from 'react';
import { SubNav } from '@/components/navigation/SubNav';

const contentStrategySubNav = [
  { href: '/dashboard/content-strategy/gaps', label: 'Content Gaps' },
  { href: '/dashboard/content-strategy/performance', label: 'Performance' },
  { href: '/dashboard/content-strategy/topics', label: 'Topics' },
];

export default function ContentStrategyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={<SubNavFallback />}>
        <SubNav items={contentStrategySubNav} />
      </Suspense>
      {children}
    </>
  );
}

function SubNavFallback() {
  return (
    <div className="h-12 w-full animate-pulse bg-white/[0.05]" />
  );
}
