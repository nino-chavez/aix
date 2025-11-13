import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Brand Management" subtitle="Manage brands and competitors" showStats={true} showFilters={true} gridColumns={3} cardCount={6} />;
}
