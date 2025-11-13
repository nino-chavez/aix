import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Assessments" subtitle="Client assessments and reports" showFilters={true} gridColumns={2} cardCount={6} />;
}
