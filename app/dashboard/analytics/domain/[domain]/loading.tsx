import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Domain Analytics" subtitle="Domain-specific insights" showStats={true} gridColumns={2} cardCount={6} />;
}
