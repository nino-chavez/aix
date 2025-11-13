import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading showStats={true} statsCount={4} gridColumns={4} cardCount={8} />;
}
