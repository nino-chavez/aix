# Architecture Fix: User Profile Creation

## Problem Identified

**Current (WRONG) Approach:**
- Database trigger with `SECURITY DEFINER` creates user profiles
- Runs during Supabase Auth's internal user creation
- Database-level logic for application concerns
- Security risk (elevated privileges)
- Can't add business logic or async operations

**This is a CODE SMELL indicating architectural misalignment.**

## Correct Architecture

### Principle: Separate Concerns

1. **Database triggers** should only handle:
   - Data integrity constraints
   - Audit logging
   - Cascade operations

2. **Application logic** (like profile creation) should be in:
   - Server-side code (Node.js)
   - With explicit permissions (service role)
   - Where we can add validation, business logic, and async operations

### The Right Pattern

```typescript
// auth/callback/route.ts or middleware
async function handleNewUser(user: User) {
  // Use service role to bypass RLS for initial profile creation
  const adminClient = getServerSupabase(); // service role client

  // Check if profile exists
  const { data: existingProfile } = await adminClient
    .from('user_profiles')
    .select('id')
    .eq('id', user.id)
    .single();

  if (!existingProfile) {
    // Create profile with application logic
    await adminClient
      .from('user_profiles')
      .insert({
        id: user.id,
        full_name: user.user_metadata.full_name,
        avatar_url: user.user_metadata.avatar_url,
      });

    // Can add more logic here:
    // - Send welcome email
    // - Create default organization
    // - Log analytics event
    // - etc.
  }
}
```

## Migration Plan

### Step 1: Remove Database Trigger
- Drop `on_auth_user_created` trigger
- Drop `create_user_profile()` function
- Database handles ONLY data integrity

### Step 2: Handle in Auth Callback
- Check for existing profile
- Create if new user
- Use service role client for elevated permissions
- Add business logic as needed

### Step 3: Add Middleware Hook (Optional)
- For future extensibility
- Can add org creation, welcome emails, etc.

## Benefits of This Approach

1. ✅ **Separation of Concerns**: Database = data, Application = logic
2. ✅ **Testable**: Can unit test profile creation logic
3. ✅ **Flexible**: Easy to add validation, async operations
4. ✅ **Secure**: Explicit permissions, no elevated privilege functions
5. ✅ **Observable**: Can add logging, monitoring, analytics
6. ✅ **Standard**: Follows Node.js/Supabase best practices

## Larger Architectural Issues to Review

Based on this pattern, we should audit:

1. **All database triggers** - Are they doing application logic?
2. **All SECURITY DEFINER functions** - Do they need elevated privileges?
3. **Service role usage** - Are we using it where appropriate?
4. **RLS policies** - Are they properly scoped?

## Recommended Action

1. Fix user profile creation using proper pattern
2. Audit all triggers and functions
3. Document when to use database vs application logic
4. Add this to coding standards
