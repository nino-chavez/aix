import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Content Gaps" subtitle="Identify content opportunities" showStats={true} showFilters={true} gridColumns={2} cardCount={6} />;
}
