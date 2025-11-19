import { QueryCollectionMembers } from '@/components/queries/QueryCollectionMembers';

export default function QueryCollectionMembersPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <div className="container mx-auto py-6">
      <QueryCollectionMembers collectionId={params.id} />
    </div>
  );
}

