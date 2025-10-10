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
      <SubNav items={contentStrategySubNav} />
      {children}
    </>
  );
}
