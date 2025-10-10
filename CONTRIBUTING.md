# Contributing to AEO/GEO Analytics

Thank you for your interest in contributing to AEO/GEO Analytics! This document provides guidelines and best practices for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Code Standards](#code-standards)
- [Testing](#testing)
- [Documentation](#documentation)
- [Pull Request Process](#pull-request-process)

## Code of Conduct

- Be respectful and inclusive
- Focus on constructive feedback
- Help others learn and grow
- Prioritize code quality and maintainability

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- pnpm (recommended) or npm
- PostgreSQL 15.x
- Supabase CLI
- Git

### Initial Setup

```bash
# Clone the repository
git clone https://github.com/signal-x-studio/aeo-geo.git
cd aeo-geo

# Install dependencies
npm install

# Copy environment variables
cp .env.local.example .env.local

# Set up Supabase locally
npx supabase start

# Run database migrations
npx supabase db reset

# Start development server
npm run dev
```

## Development Workflow

### Branching Strategy

- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - New features
- `fix/*` - Bug fixes
- `docs/*` - Documentation updates

### Creating a Feature Branch

```bash
# Create and switch to feature branch
git checkout -b feature/your-feature-name

# Make your changes
# ...

# Commit with descriptive message
git commit -m "feat: add scheduled reports functionality"

# Push to remote
git push origin feature/your-feature-name
```

### Commit Message Convention

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```
feat(reports): add scheduled reports feature
fix(auth): resolve RLS policy recursion
docs(api): update scheduled reports API documentation
refactor(services): extract email service
test(reports): add unit tests for report generator
```

## Code Standards

### TypeScript

- Use TypeScript for all new code
- Avoid `any` type (use `unknown` instead)
- Define interfaces for data structures
- Use proper type annotations

**Good:**
```typescript
interface Report {
  id: string;
  name: string;
  recipients: string[];
}

async function createReport(data: Report): Promise<{ success: boolean; error?: string }> {
  // Implementation
}
```

**Bad:**
```typescript
async function createReport(data: any): Promise<any> {
  // Implementation
}
```

### React Components

- Use functional components with hooks
- Prefer server components for data fetching
- Use client components only when needed
- Keep components small and focused

**Server Component:**
```typescript
// app/dashboard/reports/page.tsx
export default async function ReportsPage() {
  const data = await fetchReports();
  return <ReportsList reports={data} />;
}
```

**Client Component:**
```typescript
// components/reports-list.tsx
'use client';

export function ReportsList({ reports }: { reports: Report[] }) {
  const [filter, setFilter] = useState('');
  // ...
}
```

### File Naming

- Components: `PascalCase.tsx` (e.g., `ReportsList.tsx`)
- Utilities: `kebab-case.ts` (e.g., `date-utils.ts`)
- Services: `kebab-case-service.ts` (e.g., `email-service.ts`)
- Types: `kebab-case.ts` (e.g., `scheduled-reports.ts`)

### Directory Structure

```
app/                    # Next.js app directory
├── (auth)/            # Auth-related pages
├── dashboard/         # Dashboard pages
├── api/               # API routes
└── actions/           # Server actions

components/            # React components
├── ui/               # Shadcn UI components
└── feature/          # Feature-specific components

lib/                   # Shared utilities
├── services/         # Business logic services
├── types/            # TypeScript types
├── utils/            # Helper functions
└── hooks/            # Custom React hooks

docs/                  # Project documentation
├── architecture/     # System design docs
├── deployment/       # Deployment guides
├── development/      # Developer guides
└── features/         # Feature specifications

scripts/              # Utility scripts
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test path/to/test.ts

# Run E2E tests
npm run test:e2e
```

### Writing Tests

**Unit Tests:**
```typescript
// __tests__/services/report-generator.test.ts
import { ReportGenerator } from '@/lib/services/report-generator';

describe('ReportGenerator', () => {
  it('generates HTML report', async () => {
    const generator = new ReportGenerator('org-id');
    const report = await generator.generateReport(
      'executive_summary',
      'last_7_days'
    );

    expect(report.html).toBeDefined();
    expect(report.data.sections).toHaveLength(5);
  });
});
```

**Integration Tests:**
```typescript
// __tests__/api/reports.test.ts
import { GET } from '@/app/api/reports/route';

describe('Reports API', () => {
  it('requires authentication', async () => {
    const request = new Request('http://localhost/api/reports');
    const response = await GET(request);

    expect(response.status).toBe(401);
  });
});
```

**E2E Tests:**
```typescript
// __tests__/e2e/reports.spec.ts
import { test, expect } from '@playwright/test';

test('create scheduled report', async ({ page }) => {
  await page.goto('/dashboard/settings/reports');
  await page.click('text=New Report');
  await page.fill('[name="name"]', 'Test Report');
  await page.click('text=Create Report');
  await expect(page).toHaveURL('/dashboard/settings/reports');
});
```

## Documentation

### Code Comments

```typescript
/**
 * Generates a scheduled report and optionally sends it via email
 *
 * @param reportId - UUID of the scheduled report
 * @param sendEmail - Whether to send the report via email (default: true)
 * @returns Execution result with status and metrics
 */
async function executeReport(
  reportId: string,
  sendEmail: boolean = true
): Promise<ExecutionResult> {
  // Implementation
}
```

### Documentation Updates

When adding a new feature:

1. **User Documentation**: Add to `documentation/docs/user-guide/`
2. **Developer Documentation**: Add to `documentation/docs/developer-guide/`
3. **API Documentation**: Update API reference
4. **README**: Update feature list if applicable

### Documentation Structure

```markdown
# Feature Name

Brief description of the feature.

## Overview

High-level explanation of what the feature does.

## Usage

Step-by-step instructions for users.

## API Reference

Technical details for developers.

## Examples

Code examples demonstrating usage.

## Troubleshooting

Common issues and solutions.
```

## Pull Request Process

### Before Submitting

1. **Run Tests**: Ensure all tests pass
2. **Lint Code**: Run linter and fix issues
3. **Update Docs**: Document new features
4. **Self-Review**: Review your own changes
5. **Rebase**: Rebase on latest main branch

```bash
# Fetch latest changes
git fetch origin

# Rebase your branch
git rebase origin/main

# Run tests
npm test

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix
```

### Pull Request Template

```markdown
## Description

Brief description of changes

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing

- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] E2E tests added/updated
- [ ] Manual testing completed

## Checklist

- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No new warnings or errors
- [ ] Tests pass locally
```

### Review Process

1. **Automated Checks**: CI/CD runs tests and linting
2. **Code Review**: At least one approval required
3. **Address Feedback**: Make requested changes
4. **Final Approval**: Reviewer approves changes
5. **Merge**: Squash and merge to main

### After Merge

- Delete feature branch
- Verify deployment to staging
- Update project board
- Close related issues

## Database Migrations

### Creating Migrations

```bash
# Create new migration
npx supabase migration new your_migration_name

# Edit migration file
# supabase/migrations/YYYYMMDDHHMMSS_your_migration_name.sql
```

### Migration Best Practices

```sql
-- Always use IF NOT EXISTS for tables
CREATE TABLE IF NOT EXISTS scheduled_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- columns
);

-- Add comments for clarity
COMMENT ON TABLE scheduled_reports IS 'Scheduled report configurations';

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_scheduled_reports_org
  ON scheduled_reports(org_id);

-- Enable RLS
ALTER TABLE scheduled_reports ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "users_see_org_reports"
  ON scheduled_reports FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );
```

### Testing Migrations

```bash
# Reset database to test migrations
npx supabase db reset

# Verify schema
npx supabase db diff
```

## Performance Guidelines

### Database Queries

- Use indexes on frequently queried columns
- Limit result sets with `.limit()`
- Use `.select()` to fetch only needed columns
- Avoid N+1 queries

**Good:**
```typescript
const { data } = await supabase
  .from('reports')
  .select('id, name, status')
  .eq('org_id', orgId)
  .limit(100);
```

**Bad:**
```typescript
const { data } = await supabase
  .from('reports')
  .select('*')
  .eq('org_id', orgId);
```

### React Components

- Use React.memo for expensive components
- Implement proper key props in lists
- Avoid inline function definitions in render
- Use useCallback and useMemo appropriately

### Bundle Size

- Code-split large dependencies
- Use dynamic imports for heavy components
- Optimize images and assets
- Tree-shake unused code

## Security Guidelines

### Authentication

- Always verify user authentication
- Use Row Level Security (RLS) policies
- Never trust client-side data
- Validate all inputs

### Data Privacy

- Enforce organization-scoped queries
- Use service role carefully
- Log sensitive operations
- Encrypt sensitive data

### API Security

- Validate request payloads
- Use CRON_SECRET for cron endpoints
- Rate limit API endpoints
- Sanitize user inputs

## Getting Help

- **Documentation**: Check `docs/` directory
- **Issues**: Search existing GitHub issues
- **Discussions**: Use GitHub Discussions
- **Team**: Reach out to maintainers

## License

By contributing, you agree that your contributions will be licensed under the project's license.

## Recognition

Contributors will be recognized in:
- CONTRIBUTORS.md file
- Release notes
- Project README

Thank you for contributing to AEO/GEO Analytics! 🎉
