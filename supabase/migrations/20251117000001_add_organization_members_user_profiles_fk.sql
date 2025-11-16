-- Migration: Add missing foreign key between organization_members and user_profiles
-- Purpose: Fix Supabase relationship error
-- "Could not find a relationship between 'organization_members' and 'user_profiles' in the schema cache"

begin;

-- Ensure the target columns exist before adding the constraint
do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_name = 'organization_members'
      and column_name = 'user_id'
  ) then
    raise exception 'organization_members.user_id column does not exist';
  end if;

  if not exists (
    select 1
    from information_schema.columns
    where table_name = 'user_profiles'
      and column_name = 'user_id'
  ) then
    raise exception 'user_profiles.user_id column does not exist';
  end if;
end
$$;

-- Drop any existing constraint with a conflicting name to avoid migration failures
alter table organization_members
  drop constraint if exists organization_members_user_profiles_fk;

-- Create the foreign key relationship used by Supabase for join shorthand:
-- user_profiles!user_id (...)
alter table organization_members
  add constraint organization_members_user_profiles_fk
    foreign key (user_id)
    references user_profiles (user_id)
    on delete cascade;

commit;


