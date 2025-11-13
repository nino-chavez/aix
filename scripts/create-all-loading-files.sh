#!/bin/bash
# Create loading.tsx files for all async Server Components

echo "Creating loading.tsx files..."

# Main dashboard
cat > "app/dashboard/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading showStats={true} statsCount={4} gridColumns={4} cardCount={8} />;
}
EOF

# Execute page
cat > "app/dashboard/execute/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Execute Queries" subtitle="Run queries across multiple LLM providers" showFilters={true} gridColumns={1} cardCount={3} />;
}
EOF

# Generate page
cat > "app/dashboard/generate/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Generate Queries" subtitle="Create AI-powered search queries" gridColumns={1} cardCount={1} />;
}
EOF

# Brands page
cat > "app/dashboard/brands/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Brand Management" subtitle="Manage brands and competitors" showStats={true} showFilters={true} gridColumns={3} cardCount={6} />;
}
EOF

# Batches page
cat > "app/dashboard/batches/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Batch Executions" subtitle="View and manage batch query executions" showFilters={true} gridColumns={1} cardCount={5} />;
}
EOF

# Enhanced queries
cat > "app/dashboard/queries/enhanced/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Enhanced Queries" subtitle="Advanced query management" showFilters={true} gridColumns={2} cardCount={6} />;
}
EOF

# Analytics pages
cat > "app/dashboard/analytics/queries/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Query Analytics" subtitle="Analyze query performance" showStats={true} showFilters={true} gridColumns={2} cardCount={6} />;
}
EOF

cat > "app/dashboard/analytics/queries/[queryId]/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Query Details" subtitle="Detailed query analytics" showStats={true} statsCount={4} gridColumns={1} cardCount={4} />;
}
EOF

cat > "app/dashboard/analytics/queries/compare/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Compare Queries" subtitle="Side-by-side query comparison" gridColumns={2} cardCount={4} />;
}
EOF

cat > "app/dashboard/analytics/providers/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Provider Analytics" subtitle="LLM provider performance" showStats={true} statsCount={4} gridColumns={4} cardCount={4} />;
}
EOF

cat > "app/dashboard/analytics/domain/[domain]/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Domain Analytics" subtitle="Domain-specific insights" showStats={true} gridColumns={2} cardCount={6} />;
}
EOF

# Content pages
cat > "app/dashboard/content-gaps/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Content Gaps" subtitle="Identify content opportunities" showStats={true} showFilters={true} gridColumns={2} cardCount={6} />;
}
EOF

cat > "app/dashboard/content-opportunities/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Content Opportunities" subtitle="Strategic content recommendations" showFilters={true} gridColumns={2} cardCount={6} />;
}
EOF

cat > "app/dashboard/content-opportunities/[id]/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Opportunity Details" subtitle="Content opportunity analysis" showStats={true} gridColumns={1} cardCount={3} />;
}
EOF

# Schedules
cat > "app/dashboard/schedules/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Query Schedules" subtitle="Manage automated query schedules" showFilters={true} gridColumns={2} cardCount={6} />;
}
EOF

cat > "app/dashboard/schedules/[id]/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Schedule Details" subtitle="View and manage schedule" gridColumns={1} cardCount={3} />;
}
EOF

cat > "app/dashboard/schedules/new/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="New Schedule" subtitle="Create a new query schedule" gridColumns={1} cardCount={1} />;
}
EOF

# Prompts
cat > "app/dashboard/prompts/[templateId]/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Prompt Template" subtitle="Edit prompt template" gridColumns={1} cardCount={2} />;
}
EOF

cat > "app/dashboard/prompts/tests/[testId]/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Prompt Test Results" subtitle="View test results" showStats={true} gridColumns={2} cardCount={4} />;
}
EOF

# Settings pages
cat > "app/dashboard/settings/organization/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Organization Settings" subtitle="Manage organization details" gridColumns={1} cardCount={3} />;
}
EOF

cat > "app/dashboard/settings/api-keys/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="API Keys" subtitle="Manage LLM provider API keys" gridColumns={2} cardCount={4} />;
}
EOF

cat > "app/dashboard/settings/team/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Team Management" subtitle="Manage team members and roles" showFilters={true} gridColumns={1} cardCount={5} />;
}
EOF

cat > "app/dashboard/settings/views/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Custom Views" subtitle="Manage dashboard views" gridColumns={2} cardCount={4} />;
}
EOF

cat > "app/dashboard/settings/reports/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Report Templates" subtitle="Manage report templates" gridColumns={2} cardCount={6} />;
}
EOF

cat > "app/dashboard/settings/reports/new/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="New Report Template" subtitle="Create a new report template" gridColumns={1} cardCount={1} />;
}
EOF

# Admin pages
cat > "app/dashboard/admin/costs/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Cost Management" subtitle="Monitor and manage API costs" showStats={true} statsCount={4} showFilters={true} gridColumns={2} cardCount={6} />;
}
EOF

# Other pages
cat > "app/(auth)/dashboard/assessments/loading.tsx" << 'EOF'
import { PageLoading } from '@/components/ui/page-loading';

export default function Loading() {
  return <PageLoading title="Assessments" subtitle="Client assessments and reports" showFilters={true} gridColumns={2} cardCount={6} />;
}
EOF

cat > "app/query/[token]/loading.tsx" << 'EOF'
import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-12 w-96" />
        <Skeleton className="h-6 w-64" />
        <div className="space-y-4 mt-8">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  );
}
EOF

echo "✅ Created all loading.tsx files"
