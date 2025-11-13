import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Opportunity Details" subtitle="Content opportunity analysis" showStats={true} gridColumns={1} cardCount={3} />;
}
