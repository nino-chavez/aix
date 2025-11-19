import { BrandGroupMembers } from '@/components/brands/BrandGroupMembers';

export default function BrandGroupMembersPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <div className="container mx-auto py-6">
      <BrandGroupMembers groupId={params.id} />
    </div>
  );
}

