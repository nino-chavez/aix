import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Compare Queries" subtitle="Side-by-side query comparison" gridColumns={2} cardCount={4} />;
}
