import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Query Details" subtitle="Detailed query analytics" showStats={true} statsCount={4} gridColumns={1} cardCount={4} />;
}
