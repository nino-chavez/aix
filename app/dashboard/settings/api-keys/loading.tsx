import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="API Keys" subtitle="Manage LLM provider API keys" gridColumns={2} cardCount={4} />;
}
