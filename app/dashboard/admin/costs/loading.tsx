import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Cost Management" subtitle="Monitor and manage API costs" showStats={true} statsCount={4} showFilters={true} gridColumns={2} cardCount={6} />;
}
