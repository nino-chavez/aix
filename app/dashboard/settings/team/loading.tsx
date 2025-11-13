import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Team Management" subtitle="Manage team members and roles" showFilters={true} gridColumns={1} cardCount={5} />;
}
