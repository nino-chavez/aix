import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Content Opportunities" subtitle="Strategic content recommendations" showFilters={true} gridColumns={2} cardCount={6} />;
}
