import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Batch Executions" subtitle="View and manage batch query executions" showFilters={true} gridColumns={1} cardCount={5} />;
}
