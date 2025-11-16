/**
 * Domain Detail Page
 * Shows comprehensive analytics for a specific domain
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

import { ExternalLink } from 'lucide-react';
import { DomainDetailContent } from '@/components/dashboard/analytics/domain/DomainDetailContent';

interface PageProps {
  params: Promise<{
    domain: string;
  }>;
  searchParams: Promise<{
    page?: string;
  }>;
}

export default async function DomainDetailPage({ params, searchParams }: PageProps) {
  const { domain } = await params;
  const { page: pageParam } = await searchParams;

  const decodedDomain = decodeURIComponent(domain);
  const currentPage = Number(pageParam) || 1;

  return (
    <div className="space-y-6 p-6">
      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            {decodedDomain}
            <a
              href={`https://${decodedDomain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground"
            >
              <ExternalLink className="h-5 w-5" />
            </a>
          </h1>
          <p className="text-muted-foreground mt-1">Detailed citation analytics and context</p>
        </div>
      </div>

      {/* Domain Detail Content - Loaded with Suspense for progressive rendering */}
      <DomainDetailContent domain={decodedDomain} currentPage={currentPage} />
    </div>
  );
}

