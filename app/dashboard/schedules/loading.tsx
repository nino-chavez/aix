import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Query Schedules" subtitle="Manage automated query schedules" showFilters={true} gridColumns={2} cardCount={6} />;
}
