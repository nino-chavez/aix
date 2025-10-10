# Deployment Checklist - Phase 19

**Last Updated**: October 9, 2025
**Phase**: 19 - Authentication & Multi-Tenancy
**Status**: ✅ Ready for Production

---

## Pre-Deployment Verification

### ✅ Code Quality
- [x] All TypeScript compilation successful (0 errors)
- [x] Production build passing (`npm run build`)
- [x] Dev server running without errors
- [x] No console errors or warnings
- [x] ESLint warnings reviewed (only `@typescript-eslint/no-explicit-any`)

### ✅ Database
- [x] All migrations created and tested
- [x] RLS policies implemented on all tables
- [x] RLS policies tested (100% passing)
- [x] Indexes created for performance
- [x] Default organization created
- [x] Migration rollback tested

### ✅ Authentication
- [x] Supabase Auth configured
- [x] Middleware protecting dashboard routes
- [x] Server actions authenticated (20/20 files)
- [x] Session management working
- [x] Logout functionality tested

### ✅ Security
- [x] API keys encrypted (AES-256-GCM)
- [x] No plaintext secrets in code
- [x] Environment variables documented
- [x] RLS enforcing org isolation
- [x] CORS configured properly
- [x] Rate limiting considered

### ✅ Features
- [x] Organization management
- [x] Team member management
- [x] API key management
- [x] Budget settings
- [x] Query execution with org keys
- [x] Query generation with org keys

### ✅ Documentation
- [x] README.md updated
- [x] Phase 19 completion report
- [x] Executive summary
- [x] Migration guide
- [x] API reference
- [x] User guide

---

## Environment Variables Checklist

### Required Variables

```bash
# Supabase
✅ NEXT_PUBLIC_SUPABASE_URL
✅ NEXT_PUBLIC_SUPABASE_ANON_KEY
✅ SUPABASE_SERVICE_ROLE_KEY

# API Key Encryption
✅ API_KEY_ENCRYPTION_SECRET
```

### Optional Variables (Fallback API Keys)

```bash
# LLM Providers
⚠️  ANTHROPIC_API_KEY      # Optional - can set per org
⚠️  OPENAI_API_KEY         # Optional - can set per org
⚠️  GOOGLE_API_KEY         # Optional - can set per org
⚠️  PERPLEXITY_API_KEY     # Optional - can set per org
```

**Note**: LLM API keys can be configured per-organization in Settings → API Keys. Environment variables serve as fallbacks.

---

## Database Migration Checklist

### Pre-Migration

- [ ] Backup production database
  ```bash
  pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql
  ```

- [ ] Test migrations on staging
  ```bash
  npx supabase db push --db-url $STAGING_DATABASE_URL
  ```

- [ ] Verify migration count
  ```bash
  # Should have 2 new migrations:
  # - 20251010000000_create_organizations.sql
  # - 20251010010000_add_org_id_to_remaining_tables.sql
  ```

### Migration Execution

- [ ] Apply migrations to production
  ```bash
  npx supabase db push --db-url $PRODUCTION_DATABASE_URL
  ```

- [ ] Verify default organization created
  ```sql
  SELECT * FROM organizations WHERE slug = 'default';
  ```

- [ ] Check existing data migrated
  ```sql
  SELECT COUNT(*) FROM llm_queries WHERE org_id IS NOT NULL;
  ```

- [ ] Verify RLS policies active
  ```sql
  SELECT tablename, policyname
  FROM pg_policies
  WHERE schemaname = 'public'
  ORDER BY tablename;
  ```

### Post-Migration Validation

- [ ] Test authentication flow
- [ ] Verify data isolation
- [ ] Check API key encryption
- [ ] Test team management
- [ ] Validate query execution

---

## Deployment Steps

### 1. Prepare Environment

```bash
# Set all required environment variables in Vercel/hosting platform
# Generate encryption secret:
openssl rand -base64 32

# Add to Vercel:
vercel env add API_KEY_ENCRYPTION_SECRET
```

### 2. Database Migration

```bash
# Link to production database
npx supabase link --project-ref <your-project-ref>

# Push migrations
npx supabase db push
```

### 3. Build & Deploy

```bash
# Test build locally
npm run build

# Deploy to Vercel
vercel deploy --prod

# Or deploy via Git push (if auto-deploy enabled)
git push origin main
```

### 4. Post-Deployment Verification

- [ ] Visit `/login` - Authentication working
- [ ] Visit `/signup` - New user registration working
- [ ] Visit `/dashboard` - Redirects to login if not authenticated
- [ ] Visit `/dashboard/settings` - Settings pages load
- [ ] Test team invitation flow
- [ ] Test API key management
- [ ] Run test query across providers

---

## Smoke Tests (Production)

### Authentication Tests

1. **Sign Up Flow**
   - [ ] Navigate to `/signup`
   - [ ] Create new account
   - [ ] Verify email (if enabled)
   - [ ] Check default organization created
   - [ ] Redirected to dashboard

2. **Login Flow**
   - [ ] Navigate to `/login`
   - [ ] Enter credentials
   - [ ] Successfully authenticated
   - [ ] Redirected to dashboard

3. **Session Management**
   - [ ] Session persists on page reload
   - [ ] Logout works correctly
   - [ ] Expired sessions redirect to login

### Team Management Tests

1. **View Team**
   - [ ] Navigate to Settings → Team
   - [ ] See current user as admin
   - [ ] Team member list displays

2. **Invite User**
   - [ ] Click "Invite User"
   - [ ] Enter email and role
   - [ ] Invitation created successfully
   - [ ] Appears in pending invites

3. **Manage Roles**
   - [ ] Change team member role
   - [ ] Role updates immediately
   - [ ] Cannot demote self from admin

### API Key Tests

1. **Add API Key**
   - [ ] Navigate to Settings → API Keys
   - [ ] Add Anthropic key
   - [ ] Key appears masked
   - [ ] Last used timestamp shows

2. **Use API Key**
   - [ ] Navigate to Execute Query
   - [ ] Run query with Claude
   - [ ] Query uses org-specific key
   - [ ] Last used timestamp updates

3. **Fallback to Env**
   - [ ] Delete org-specific key
   - [ ] Run query again
   - [ ] Falls back to environment variable
   - [ ] Query executes successfully

### Data Isolation Tests

1. **Cross-Org Verification**
   - [ ] Create second test organization
   - [ ] Add data to org 1
   - [ ] Switch to org 2
   - [ ] Verify org 1 data not visible
   - [ ] Run RLS test script

2. **Query Isolation**
   - [ ] Run query in org 1
   - [ ] Check `llm_queries` table
   - [ ] Verify `org_id` set correctly
   - [ ] Verify other orgs can't see query

---

## Rollback Plan

### If Deployment Fails

1. **Revert Code**
   ```bash
   # Revert to previous commit
   git revert HEAD
   git push origin main

   # Or rollback in Vercel dashboard
   # Deployments → Select previous deployment → Promote
   ```

2. **Rollback Database**
   ```bash
   # Restore from backup
   psql $DATABASE_URL < backup_YYYYMMDD_HHMMSS.sql

   # Or manually drop new tables
   DROP TABLE IF EXISTS invites CASCADE;
   DROP TABLE IF EXISTS api_keys CASCADE;
   DROP TABLE IF EXISTS user_profiles CASCADE;
   DROP TABLE IF EXISTS organization_members CASCADE;
   DROP TABLE IF EXISTS organizations CASCADE;

   # Remove org_id columns
   ALTER TABLE llm_queries DROP COLUMN IF EXISTS org_id;
   # ... repeat for other tables
   ```

3. **Communication**
   - [ ] Notify team of rollback
   - [ ] Document what went wrong
   - [ ] Plan remediation
   - [ ] Schedule retry

---

## Performance Monitoring

### Metrics to Watch

**Response Times**:
- Dashboard load: <2s
- Query execution: <10s (depending on provider)
- API key retrieval: <100ms
- RLS query overhead: <5ms

**Database**:
- Connection pool utilization
- Query performance (slow query log)
- RLS policy execution time
- Index usage

**Authentication**:
- Session creation time
- Login success rate
- Session expiration handling
- Middleware overhead

### Monitoring Tools

- [ ] Vercel Analytics enabled
- [ ] Supabase Dashboard monitoring
- [ ] Error tracking (Sentry/similar)
- [ ] Performance monitoring (New Relic/similar)

---

## Security Checklist

### Before Going Live

- [ ] All environment variables in secure storage
- [ ] API keys not committed to Git
- [ ] HTTPS enforced
- [ ] CORS configured correctly
- [ ] Rate limiting enabled
- [ ] Session timeout configured
- [ ] Password requirements enforced
- [ ] Email verification enabled (optional)
- [ ] 2FA available (optional)

### Ongoing Security

- [ ] Regular security audits
- [ ] Dependency updates
- [ ] Supabase security patches
- [ ] API key rotation policy
- [ ] Access log review
- [ ] Failed login monitoring

---

## Support & Troubleshooting

### Common Issues

**Issue**: Users can't sign up
- Check Supabase auth settings
- Verify email provider configured
- Check email confirmation settings

**Issue**: API keys not working
- Verify `API_KEY_ENCRYPTION_SECRET` set
- Check key encryption format
- Verify org association

**Issue**: RLS blocking queries
- Check user's org membership
- Verify org_id on resources
- Review RLS policies

**Issue**: Session expires too quickly
- Check Supabase session timeout
- Verify refresh token handling
- Review middleware logic

### Getting Help

- **Documentation**: See `PHASE_19_COMPLETION_REPORT.md`
- **Code Reference**: Check inline comments
- **Database Schema**: Review migration files
- **Supabase**: https://supabase.com/docs
- **Next.js**: https://nextjs.org/docs

---

## Post-Deployment Tasks

### Immediate (Day 1)

- [ ] Monitor error rates
- [ ] Check authentication metrics
- [ ] Verify API key encryption
- [ ] Test from different devices
- [ ] Check mobile responsiveness

### Short-term (Week 1)

- [ ] Collect user feedback
- [ ] Monitor performance metrics
- [ ] Review security logs
- [ ] Test edge cases
- [ ] Document any issues

### Long-term (Month 1)

- [ ] Review usage patterns
- [ ] Optimize slow queries
- [ ] Plan feature enhancements
- [ ] Update documentation
- [ ] Plan next phase

---

## Success Criteria

Deployment is successful when:

- ✅ All users can authenticate
- ✅ Team management working
- ✅ API keys encrypting/decrypting
- ✅ Queries executing with org keys
- ✅ RLS enforcing data isolation
- ✅ No error spikes
- ✅ Performance within targets
- ✅ Zero security incidents

---

## Sign-off

**Technical Lead**: ___________________ Date: ___________

**Security Review**: ___________________ Date: ___________

**QA Approval**: ___________________ Date: ___________

**Product Owner**: ___________________ Date: ___________

---

**Deployment Status**: ⏳ PENDING
**Go-Live Date**: ___________
**Rollback Deadline**: ___________ (24 hours from deployment)
