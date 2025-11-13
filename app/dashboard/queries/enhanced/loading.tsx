import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Enhanced Queries" subtitle="Advanced query management" showFilters={true} gridColumns={2} cardCount={6} />;
}
