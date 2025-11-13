import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Provider Analytics" subtitle="LLM provider performance" showStats={true} statsCount={4} gridColumns={4} cardCount={4} />;
}
