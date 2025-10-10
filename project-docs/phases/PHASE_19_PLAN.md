# Phase 19: Authentication & Multi-Tenancy - Implementation Plan

**Status**: 🚧 In Progress
**Priority**: 🔴 CRITICAL
**Estimated Effort**: 12-15 days
**Dependencies**: None (Foundation phase)

---

## Executive Summary

Phase 19 implements the authentication and multi-tenancy foundation that was originally planned in the PRODUCT_ROADMAP but skipped. This is a **blocking requirement** for all user-centric features and proper data isolation.

**Core Problem**: Currently, the application has no authentication, no user context, and no data isolation. All `org_id` columns in the database are unused.

**Solution**: Implement Supabase Auth, create organizations/teams/roles, enable Row Level Security, and build admin settings UI.

---

## Goals

1. ✅ User authentication (signup, login, logout)
2. ✅ Organization management (create, invite, roles)
3. ✅ Row Level Security (data isolation per org)
4. ✅ Admin settings panel (org config, API keys, budgets)
5. ✅ User roles and permissions (admin, editor, analyst, viewer)

---

## Sprint Breakdown

### Sprint 1: Authentication Foundation (3-4 days)

#### Sprint 1.1: Supabase Auth Setup
**Tasks**:
- [ ] Configure Supabase Auth providers (email/password, Google OAuth)
- [ ] Create auth helper functions (`lib/auth/client-auth.ts`)
- [ ] Update server-auth.ts to use real auth
- [ ] Create auth middleware (`middleware.ts`)
- [ ] Add auth context provider

**Deliverables**:
- Working signup/login/logout flow
- Protected routes (redirect to login if not authenticated)
- Session management

**Files**:
```
lib/auth/
  ├── client-auth.ts      # Client-side auth helpers
  ├── server-auth.ts      # Server-side auth (UPDATE)
  └── auth-context.tsx    # React context for auth state
middleware.ts             # Route protection
```

---

#### Sprint 1.2: Auth UI Pages
**Tasks**:
- [ ] Create `/login` page
- [ ] Create `/signup` page
- [ ] Create `/onboarding` page (org creation)
- [ ] Create password reset flow
- [ ] Add user menu dropdown to dashboard layout

**Deliverables**:
- Complete auth UI with form validation
- Email verification flow
- Password reset via email
- User profile dropdown

**Files**:
```
app/
  ├── (auth)/
  │   ├── login/
  │   │   └── page.tsx
  │   ├── signup/
  │   │   └── page.tsx
  │   ├── reset-password/
  │   │   └── page.tsx
  │   └── layout.tsx      # Auth-specific layout
  └── onboarding/
      └── page.tsx        # First-time org setup
components/auth/
  ├── LoginForm.tsx
  ├── SignupForm.tsx
  ├── ResetPasswordForm.tsx
  └── UserMenu.tsx        # Dropdown in dashboard
```

---

### Sprint 2: Organizations & Teams (3-4 days)

#### Sprint 2.1: Database Schema
**Tasks**:
- [ ] Create migration for organizations, members, profiles
- [ ] Add RLS policies for all existing tables
- [ ] Migrate existing data to default organization
- [ ] Create database functions for org management

**Deliverables**:
- Complete organization schema
- All tables have RLS enabled
- Existing queries assigned to default org

**Migration**:
```sql
-- File: supabase/migrations/20251010000000_create_organizations.sql

-- Organizations table
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  your_domain TEXT, -- Primary domain for citation tracking
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Organization members
CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('admin', 'editor', 'analyst', 'viewer')) NOT NULL,
  joined_at TIMESTAMP DEFAULT NOW(),
  invited_by UUID REFERENCES auth.users(id),
  UNIQUE(org_id, user_id)
);

-- User profiles (extends auth.users)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  default_org_id UUID REFERENCES organizations(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create default organization for existing data
INSERT INTO organizations (id, name, slug, your_domain)
VALUES (
  '00000000-0000-0000-0000-000000000001'::uuid,
  'Default Organization',
  'default',
  NULL
);

-- Update all existing tables to reference default org
UPDATE llm_queries SET org_id = '00000000-0000-0000-0000-000000000001'::uuid
WHERE org_id IS NULL;

-- Enable RLS on all tables
ALTER TABLE llm_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE citations ENABLE ROW LEVEL SECURITY;
ALTER TABLE batch_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cost_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE citation_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE citation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitive_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE citation_gaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_dashboards ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their org's data
CREATE POLICY "org_isolation_policy"
  ON llm_queries
  FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Repeat policy for all tables (automated in migration)

-- Helper function: Get user's organizations
CREATE OR REPLACE FUNCTION get_user_orgs(user_id UUID)
RETURNS TABLE (org_id UUID, role TEXT) AS $$
BEGIN
  RETURN QUERY
  SELECT om.org_id, om.role
  FROM organization_members om
  WHERE om.user_id = get_user_orgs.user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function: Check if user has role in org
CREATE OR REPLACE FUNCTION user_has_role(
  check_user_id UUID,
  check_org_id UUID,
  required_role TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  user_role TEXT;
BEGIN
  SELECT role INTO user_role
  FROM organization_members
  WHERE user_id = check_user_id
    AND org_id = check_org_id;

  IF user_role IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Role hierarchy: admin > editor > analyst > viewer
  CASE required_role
    WHEN 'viewer' THEN RETURN TRUE;
    WHEN 'analyst' THEN RETURN user_role IN ('analyst', 'editor', 'admin');
    WHEN 'editor' THEN RETURN user_role IN ('editor', 'admin');
    WHEN 'admin' THEN RETURN user_role = 'admin';
    ELSE RETURN FALSE;
  END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

#### Sprint 2.2: Organization Service Layer
**Tasks**:
- [ ] Create OrganizationService
- [ ] Implement invite system (email invites)
- [ ] Create role management functions
- [ ] Add org switching logic (if user in multiple orgs)

**Deliverables**:
- Complete org CRUD operations
- Invite generation and acceptance
- Role assignment and validation

**Files**:
```typescript
// lib/services/organization-service.ts

export class OrganizationService {
  constructor(private supabase: SupabaseClient) {}

  async createOrganization(data: {
    name: string;
    slug: string;
    your_domain?: string;
  }): Promise<Organization> {
    // Create org
    // Add creator as admin
  }

  async inviteUser(orgId: string, email: string, role: Role): Promise<Invite> {
    // Generate invite token
    // Send invite email
    // Create pending invite record
  }

  async acceptInvite(token: string, userId: string): Promise<void> {
    // Validate token
    // Add user to org
    // Delete invite
  }

  async updateMemberRole(
    orgId: string,
    userId: string,
    newRole: Role
  ): Promise<void> {
    // Check if requester is admin
    // Update role
  }

  async removeMember(orgId: string, userId: string): Promise<void> {
    // Check if requester is admin
    // Cannot remove last admin
    // Delete membership
  }

  async getUserOrganizations(userId: string): Promise<Organization[]> {
    // Get all orgs user is a member of
  }
}
```

---

### Sprint 3: Admin Settings UI (3-4 days)

#### Sprint 3.1: Settings Pages
**Tasks**:
- [ ] Create `/dashboard/settings` layout
- [ ] Create `/dashboard/settings/organization` page
- [ ] Create `/dashboard/settings/team` page
- [ ] Create `/dashboard/settings/api-keys` page
- [ ] Create `/dashboard/settings/budgets` page

**Deliverables**:
- Complete settings navigation
- Organization profile editor
- Team member management
- API key configuration per org
- Budget configuration per org

**Files**:
```
app/dashboard/settings/
  ├── layout.tsx          # Settings sidebar navigation
  ├── organization/
  │   └── page.tsx        # Org name, domain, logo
  ├── team/
  │   └── page.tsx        # Members, invites, roles
  ├── api-keys/
  │   └── page.tsx        # LLM provider API keys
  ├── budgets/
  │   └── page.tsx        # Budget configuration
  └── billing/            # Future: payment/subscription
      └── page.tsx
components/settings/
  ├── OrganizationForm.tsx
  ├── TeamMemberList.tsx
  ├── InviteUserDialog.tsx
  ├── ApiKeyManager.tsx
  └── BudgetConfigForm.tsx
```

---

#### Sprint 3.2: API Key Management
**Tasks**:
- [ ] Move API keys from env vars to database (encrypted)
- [ ] Create api_keys table
- [ ] Implement encryption/decryption for keys
- [ ] Update LLMService to fetch keys from database
- [ ] Add UI for managing keys per org

**Migration**:
```sql
-- Store encrypted API keys per org
CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('anthropic', 'openai', 'google', 'perplexity')),
  encrypted_key TEXT NOT NULL, -- Encrypted with org-specific key
  key_name TEXT, -- e.g., "Production", "Testing"
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  last_used_at TIMESTAMP,
  UNIQUE(org_id, provider, key_name)
);

-- Enable RLS
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_api_keys_policy"
  ON api_keys
  FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );
```

**Service**:
```typescript
// lib/services/api-key-service.ts

export class ApiKeyService {
  async saveApiKey(
    orgId: string,
    provider: string,
    apiKey: string,
    keyName?: string
  ): Promise<void> {
    // Encrypt key with org-specific encryption key
    const encrypted = await this.encrypt(apiKey, orgId);

    // Store encrypted key
    await this.supabase.from('api_keys').insert({
      org_id: orgId,
      provider,
      encrypted_key: encrypted,
      key_name: keyName,
    });
  }

  async getApiKey(orgId: string, provider: string): Promise<string | null> {
    const { data } = await this.supabase
      .from('api_keys')
      .select('encrypted_key')
      .eq('org_id', orgId)
      .eq('provider', provider)
      .eq('is_active', true)
      .single();

    if (!data) return null;

    // Decrypt key
    return await this.decrypt(data.encrypted_key, orgId);
  }

  private async encrypt(plaintext: string, orgId: string): Promise<string> {
    // Use Web Crypto API or library like crypto-js
    // Derive encryption key from org ID + app secret
  }

  private async decrypt(ciphertext: string, orgId: string): Promise<string> {
    // Decrypt using same key derivation
  }
}
```

---

### Sprint 4: Integration & Migration (2-3 days)

#### Sprint 4.1: Update Existing Services
**Tasks**:
- [ ] Update all server actions to require auth
- [ ] Update all services to accept orgId parameter
- [ ] Update all queries to filter by org_id
- [ ] Update all API routes to check permissions
- [ ] Add org context to React components

**Example Updates**:
```typescript
// BEFORE: app/actions/queries.ts
export async function executeQuery(queryId: string) {
  const { data } = await supabase
    .from('llm_queries')
    .select('*')
    .eq('id', queryId)
    .single();
  // ...
}

// AFTER: app/actions/queries.ts
export async function executeQuery(queryId: string) {
  // Require authentication
  const user = await requireAuth();

  // Get user's org
  const { orgId } = await getUserOrg(user.id);

  // Query with org isolation (RLS handles this automatically)
  const { data } = await supabase
    .from('llm_queries')
    .select('*')
    .eq('id', queryId)
    .single(); // RLS ensures this is user's org

  // ...
}
```

---

#### Sprint 4.2: Testing & Validation
**Tasks**:
- [ ] Test signup flow
- [ ] Test login/logout
- [ ] Test organization creation
- [ ] Test user invite flow
- [ ] Test role-based access control
- [ ] Test data isolation (user A can't see user B's data)
- [ ] Test API key encryption/decryption
- [ ] Load test RLS policies

**Test Cases**:
```typescript
// tests/integration/auth.test.ts
describe('Authentication', () => {
  it('should sign up new user', async () => {
    const { user } = await signUp({ email, password });
    expect(user).toBeDefined();
  });

  it('should create organization on signup', async () => {
    const { user } = await signUp({ email, password });
    const orgs = await getOrganizations(user.id);
    expect(orgs).toHaveLength(1);
  });

  it('should isolate data between orgs', async () => {
    // Create two users in different orgs
    const user1 = await createUserWithOrg('user1@test.com');
    const user2 = await createUserWithOrg('user2@test.com');

    // User1 creates query
    const query = await createQuery(user1.orgId, 'test query');

    // User2 should NOT see user1's query
    const user2Queries = await getQueries(user2.orgId);
    expect(user2Queries).not.toContainEqual(query);
  });
});
```

---

## Database Schema Summary

### New Tables

**organizations**
- `id` (UUID, PK)
- `name` (TEXT)
- `slug` (TEXT, unique)
- `your_domain` (TEXT, nullable)
- `created_at`, `updated_at`

**organization_members**
- `id` (UUID, PK)
- `org_id` (UUID, FK → organizations)
- `user_id` (UUID, FK → auth.users)
- `role` (TEXT: admin, editor, analyst, viewer)
- `joined_at`, `invited_by`

**user_profiles**
- `id` (UUID, PK, FK → auth.users)
- `full_name` (TEXT)
- `avatar_url` (TEXT)
- `default_org_id` (UUID, FK → organizations)
- `created_at`, `updated_at`

**api_keys**
- `id` (UUID, PK)
- `org_id` (UUID, FK → organizations)
- `provider` (TEXT: anthropic, openai, google, perplexity)
- `encrypted_key` (TEXT)
- `key_name` (TEXT, nullable)
- `is_active` (BOOLEAN)
- `created_at`, `last_used_at`

**invites** (optional, for email invites)
- `id` (UUID, PK)
- `org_id` (UUID, FK → organizations)
- `email` (TEXT)
- `role` (TEXT)
- `token` (TEXT, unique)
- `invited_by` (UUID, FK → auth.users)
- `expires_at` (TIMESTAMP)
- `accepted_at` (TIMESTAMP, nullable)

---

## API Routes

### Authentication
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/reset-password` - Request password reset
- `POST /api/auth/verify-email` - Verify email

### Organizations
- `POST /api/organizations` - Create org
- `GET /api/organizations/:id` - Get org details
- `PUT /api/organizations/:id` - Update org
- `DELETE /api/organizations/:id` - Delete org

### Team Management
- `POST /api/organizations/:id/invites` - Invite user
- `POST /api/invites/:token/accept` - Accept invite
- `GET /api/organizations/:id/members` - List members
- `PUT /api/organizations/:id/members/:userId` - Update role
- `DELETE /api/organizations/:id/members/:userId` - Remove member

### API Keys
- `POST /api/organizations/:id/api-keys` - Add API key
- `GET /api/organizations/:id/api-keys` - List keys (masked)
- `DELETE /api/organizations/:id/api-keys/:keyId` - Delete key

---

## UI Components

### Auth Components
- `LoginForm` - Email/password login
- `SignupForm` - Email/password signup
- `ResetPasswordForm` - Password reset
- `GoogleOAuthButton` - Google sign-in
- `UserMenu` - Dropdown (profile, settings, logout)

### Settings Components
- `OrganizationForm` - Edit org details
- `TeamMemberList` - List members with roles
- `InviteUserDialog` - Send invite modal
- `ApiKeyManager` - Manage LLM API keys
- `BudgetConfigForm` - Configure budgets per org

---

## Success Criteria

- ✅ Users can sign up, log in, log out
- ✅ Users automatically get an organization on signup
- ✅ Admins can invite users to their organization
- ✅ Users can only see data from their organization (RLS enforced)
- ✅ Admins can configure API keys per organization
- ✅ Admins can manage budgets per organization
- ✅ Role-based permissions work (admin, editor, analyst, viewer)
- ✅ Existing data migrated to default organization
- ✅ No breaking changes to existing features

---

## Risks & Mitigations

**Risk 1: Breaking existing functionality**
- Mitigation: Comprehensive testing, staged rollout, default org for existing data

**Risk 2: RLS performance impact**
- Mitigation: Index on org_id columns, query performance testing

**Risk 3: API key security**
- Mitigation: Proper encryption, key rotation strategy, audit logging

**Risk 4: Complex invite flow**
- Mitigation: Clear UX, email notifications, invite expiration

---

## Next Steps

After Phase 19 completion:
1. **Phase 20: Brand Intelligence** - Now safe to add brand tracking per org
2. **Phase 21: Prompt Testing** - Users can save/version prompts per org
3. **Phase 22: UX/Workflow** - Personalized views per user
4. All future features can assume authenticated, org-isolated context

---

**Created**: 2025-10-09
**Status**: Ready for Implementation
**Estimated Completion**: 2025-10-24 (2 weeks)
