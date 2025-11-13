import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Query Analytics" subtitle="Analyze query performance" showStats={true} showFilters={true} gridColumns={2} cardCount={6} />;
}
