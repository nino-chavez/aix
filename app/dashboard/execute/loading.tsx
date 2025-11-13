import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Execute Queries" subtitle="Run queries across multiple LLM providers" showFilters={true} gridColumns={1} cardCount={3} />;
}
