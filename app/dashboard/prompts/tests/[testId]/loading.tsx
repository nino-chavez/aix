import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Prompt Test Results" subtitle="View test results" showStats={true} gridColumns={2} cardCount={4} />;
}
