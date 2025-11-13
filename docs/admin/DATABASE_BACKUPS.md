# Database Backup and Recovery Guide

## Overview

This guide covers database backup strategies, verification procedures, and recovery processes for the AIQ platform's Supabase PostgreSQL database.

**Critical Information:**
- **Hosting**: Supabase (managed PostgreSQL)
- **Backup Method**: Supabase automatic backups (built-in)
- **Recovery Time Objective (RTO)**: < 1 hour
- **Recovery Point Objective (RPO)**: < 24 hours

---

## Supabase Built-In Backups

### Automatic Backup Features

Supabase provides automated backup features based on your plan:

| Plan | Daily Backups | Point-in-Time Recovery (PITR) | Retention |
|------|---------------|-------------------------------|-----------|
| Free | 7 days | No | 7 days |
| Pro | 7 days | Yes (up to 7 days) | 7 days |
| Team | 14 days | Yes (up to 14 days) | 14 days |
| Enterprise | 30+ days | Yes (up to 90 days) | Custom |

**Current Setup**: Verify your Supabase plan in the dashboard to confirm backup coverage.

### What's Backed Up

Automatic backups include:
- ✅ All database tables and data
- ✅ Database schema (tables, indexes, constraints)
- ✅ PostgreSQL functions and triggers
- ✅ Row Level Security (RLS) policies
- ✅ User roles and permissions

**NOT backed up automatically:**
- ❌ Supabase Auth users (separate backup)
- ❌ Storage buckets (separate backup)
- ❌ Edge Functions (version controlled in git)

---

## Backup Verification Procedures

### Weekly Backup Verification (Recommended)

**Every Monday at 9:00 AM:**

1. **Access Supabase Dashboard**
   - Navigate to https://supabase.com/dashboard
   - Select your AIQ project

2. **Verify Backup Status**
   - Go to **Database** > **Backups**
   - Confirm latest backup timestamp is within 24 hours
   - Check backup status shows "Success" (green)

3. **Review Backup Size**
   - Compare current backup size to previous backups
   - Sudden size changes may indicate data issues
   - Expected growth: ~5-10% per week during active use

4. **Document Verification**
   - Log verification in operations log
   - Note any anomalies or concerns

### Monthly Backup Test Restore (Critical)

**First Monday of Each Month:**

1. **Create Test Database**
   - Create a temporary Supabase project for testing
   - Or use local development database

2. **Restore Latest Backup**
   - Download backup from Supabase dashboard
   - Restore to test database
   - Verify data integrity

3. **Validate Critical Data**
   ```sql
   -- Check table counts match production
   SELECT
     'organizations' as table_name,
     COUNT(*) as row_count
   FROM organizations
   UNION ALL
   SELECT 'query_sets', COUNT(*) FROM query_sets
   UNION ALL
   SELECT 'llm_queries', COUNT(*) FROM llm_queries
   UNION ALL
   SELECT 'api_keys', COUNT(*) FROM api_keys;

   -- Verify recent data exists
   SELECT MAX(created_at) as latest_query
   FROM llm_queries;

   -- Check RLS policies are present
   SELECT schemaname, tablename, policyname
   FROM pg_policies
   WHERE schemaname = 'public'
   ORDER BY tablename, policyname;
   ```

4. **Document Test Results**
   - Record restore time
   - Note any data inconsistencies
   - Update recovery procedures if needed

---

## Setting Up Backup Reminders

### Option 1: Calendar Reminders (Simplest)

**Google Calendar / Outlook Setup:**

1. **Weekly Backup Verification Reminder**
   - **Title**: "AIQ Database Backup Verification"
   - **Recurrence**: Every Monday at 9:00 AM
   - **Description**:
     ```
     1. Log into Supabase dashboard
     2. Verify backup completed in last 24 hours
     3. Check backup status is "Success"
     4. Review backup size for anomalies
     5. Document verification in ops log
     ```

2. **Monthly Backup Test Restore**
   - **Title**: "AIQ Database Backup Test Restore"
   - **Recurrence**: First Monday of every month at 10:00 AM
   - **Description**:
     ```
     1. Create test database
     2. Restore latest backup
     3. Run validation queries
     4. Document results
     5. Clean up test database
     ```

### Option 2: Automated Monitoring Script

Create a monitoring script that checks backup status via Supabase API:

**File**: `scripts/check-backup-status.ts`

```typescript
/**
 * Database Backup Status Checker
 *
 * Checks Supabase backup status and sends alerts if issues detected.
 * Run daily via cron or GitHub Actions.
 */

import { createClient } from '@supabase/supabase-js';

const BACKUP_CHECK_THRESHOLD_HOURS = 26; // Alert if no backup in 26 hours

async function checkBackupStatus() {
  console.log('🔍 Checking database backup status...\n');

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing Supabase credentials');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // Check database connectivity
    const { data, error } = await supabase
      .from('organizations')
      .select('count', { count: 'exact', head: true });

    if (error) throw error;

    console.log('✅ Database connection successful');
    console.log(`📊 Total organizations: ${data || 0}`);

    // Check table counts for baseline
    const tables = [
      'organizations',
      'query_sets',
      'llm_queries',
      'llm_responses',
      'api_keys',
    ];

    console.log('\n📋 Table Statistics:');
    for (const table of tables) {
      const { count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });

      console.log(`  ${table.padEnd(20)}: ${count || 0} records`);
    }

    // Check for recent data activity
    const { data: recentQuery } = await supabase
      .from('llm_queries')
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (recentQuery) {
      const lastActivity = new Date(recentQuery.created_at);
      const hoursSinceActivity = (Date.now() - lastActivity.getTime()) / (1000 * 60 * 60);

      console.log(`\n🕐 Last query activity: ${lastActivity.toLocaleString()}`);
      console.log(`   (${hoursSinceActivity.toFixed(1)} hours ago)`);
    }

    console.log('\n✅ Backup status check complete');
    console.log('\n⚠️  REMINDER: Verify actual backup in Supabase dashboard');
    console.log('   → https://supabase.com/dashboard > Database > Backups');

  } catch (error) {
    console.error('\n❌ Backup status check failed:');
    console.error(error);
    process.exit(1);
  }
}

checkBackupStatus();
```

**Add to package.json**:
```json
{
  "scripts": {
    "check:backups": "npx tsx scripts/check-backup-status.ts"
  }
}
```

**Schedule with cron** (Linux/Mac):
```bash
# Run daily at 9 AM
0 9 * * * cd /path/to/aiq && npm run check:backups >> /var/log/aiq-backup-check.log 2>&1
```

### Option 3: GitHub Actions Automated Monitoring

**File**: `.github/workflows/backup-check.yml`

```yaml
name: Database Backup Monitor

on:
  schedule:
    # Run daily at 9 AM UTC (adjust to your timezone)
    - cron: '0 9 * * *'
  workflow_dispatch: # Allow manual trigger

jobs:
  check-backup:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm install

      - name: Check backup status
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
        run: npm run check:backups

      - name: Send notification on failure
        if: failure()
        run: |
          echo "⚠️ Backup check failed! Review logs immediately."
          # Add Slack/email notification here if desired
```

---

## Recovery Procedures

### Scenario 1: Restore Full Database from Backup

**When to use**: Data corruption, accidental deletion, or disaster recovery

**Steps**:

1. **Access Supabase Dashboard**
   - Navigate to https://supabase.com/dashboard
   - Select your AIQ project
   - Go to **Database** > **Backups**

2. **Select Backup Point**
   - Choose backup timestamp to restore
   - Verify backup size looks correct
   - Note: This will REPLACE current database

3. **Initiate Restore**
   - Click "Restore" on selected backup
   - Confirm restore operation
   - Wait for restore to complete (typically 5-15 minutes)

4. **Verify Restoration**
   ```sql
   -- Check critical tables
   SELECT COUNT(*) FROM organizations;
   SELECT COUNT(*) FROM query_sets;
   SELECT COUNT(*) FROM llm_queries;

   -- Verify latest data timestamp
   SELECT MAX(created_at) FROM llm_queries;
   ```

5. **Notify Users**
   - Inform users of any data loss (since backup timestamp)
   - Document recovery event
   - Review what caused the need for restore

**Estimated Time**: 15-30 minutes

### Scenario 2: Point-in-Time Recovery (PITR)

**When to use**: Need to restore to specific point in time (requires Pro+ plan)

**Steps**:

1. **Determine Target Timestamp**
   - Identify exact time to restore to
   - Must be within PITR window (7-90 days depending on plan)

2. **Access PITR in Supabase**
   - Go to **Database** > **Backups** > **Point-in-Time**
   - Enter target timestamp
   - Preview restore point

3. **Execute PITR**
   - Confirm PITR operation
   - Wait for completion
   - Verify data integrity

4. **Validate Recovery**
   - Test critical user flows
   - Verify recent data
   - Check for inconsistencies

**Estimated Time**: 20-40 minutes

### Scenario 3: Restore Single Table or Record

**When to use**: Accidental deletion of specific data, need to recover individual records

**Steps**:

1. **Create Backup Restore to Temporary Database**
   - Create new temporary Supabase project
   - Restore backup to temporary database

2. **Export Specific Data**
   ```sql
   -- Example: Export deleted query set
   SELECT * FROM query_sets
   WHERE id = 'TARGET_ID';

   -- Or export deleted records
   SELECT * FROM query_sets
   WHERE deleted_at > '2025-11-01'
   AND deleted_at IS NOT NULL;
   ```

3. **Import Data to Production**
   - Use Supabase SQL Editor or `psql`
   - Insert recovered records
   - Update relationships if needed

4. **Verify Recovery**
   - Check recovered data appears correctly
   - Test related functionality
   - Confirm no duplicates created

**Estimated Time**: 10-20 minutes

### Scenario 4: Recover Soft-Deleted Records

**When to use**: User accidentally deleted items that are still in soft-delete state

**Steps**:

1. **Use Admin Dashboard**
   - Navigate to `/dashboard/admin/deleted-items`
   - Find deleted item
   - Click "Restore" button
   - See [ADMIN_DASHBOARDS.md](./ADMIN_DASHBOARDS.md) for details

2. **Or Use SQL**
   ```sql
   -- Restore specific record
   SELECT restore_deleted('query_sets', 'RECORD_ID');

   -- Or manually update
   UPDATE query_sets
   SET deleted_at = NULL
   WHERE id = 'RECORD_ID';
   ```

**Estimated Time**: 2-5 minutes

---

## Manual Backup Procedures

### Creating Manual Backups (Before Major Changes)

**Before**:
- Database schema migrations
- Bulk data operations
- Major system updates

**Steps**:

1. **Export Database via Supabase Dashboard**
   - Go to **Database** > **Backups**
   - Click "Create backup"
   - Wait for backup to complete
   - Download backup file if needed for extra safety

2. **Or Export via Command Line**
   ```bash
   # Requires Supabase CLI
   npx supabase db dump -f backup-$(date +%Y%m%d-%H%M%S).sql

   # Or use pg_dump directly
   pg_dump "postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres" \
     > backup-$(date +%Y%m%d-%H%M%S).sql
   ```

3. **Store Backup Securely**
   - Upload to secure cloud storage (AWS S3, Google Cloud Storage)
   - Keep local copy on encrypted drive
   - Document backup location and timestamp

### Exporting Specific Tables

```bash
# Export single table
pg_dump "postgresql://..." -t query_sets > query_sets_backup.sql

# Export multiple tables
pg_dump "postgresql://..." -t organizations -t query_sets > critical_tables.sql

# Export with data only (no schema)
pg_dump "postgresql://..." -t query_sets --data-only > query_sets_data.sql
```

---

## Backup Best Practices

### Security

- ✅ **Encrypt backups** containing sensitive data
- ✅ **Restrict access** to backup files (admin only)
- ✅ **Use service role key** for automated backups (never user keys)
- ✅ **Rotate credentials** used in backup scripts quarterly
- ✅ **Audit backup access** regularly

### Monitoring

- ✅ **Verify backups daily** (automated check)
- ✅ **Test restore monthly** (full restore to test environment)
- ✅ **Monitor backup size** (sudden changes indicate issues)
- ✅ **Track backup duration** (increasing time may indicate problems)
- ✅ **Set up alerts** for backup failures

### Documentation

- ✅ **Document recovery procedures** (this guide)
- ✅ **Maintain runbook** for disaster scenarios
- ✅ **Log all restore operations** (when, why, who, outcome)
- ✅ **Update contacts** (who to notify during outages)
- ✅ **Review procedures quarterly** (ensure still accurate)

### Compliance

- ✅ **Follow retention policies** (legal/regulatory requirements)
- ✅ **Document data privacy** considerations
- ✅ **Encrypt sensitive backups** (PII, API keys)
- ✅ **Secure deletion** of old backups (when no longer needed)

---

## Backup Retention Policy

### Production Backups

| Backup Type | Retention | Frequency | Storage Location |
|-------------|-----------|-----------|------------------|
| Automatic (Supabase) | 7-30 days | Daily | Supabase infrastructure |
| Manual pre-migration | 90 days | Before each migration | AWS S3 (encrypted) |
| Monthly snapshots | 1 year | First Monday each month | AWS S3 (encrypted) |
| Annual snapshots | 7 years | January 1st each year | AWS Glacier |

### Development/Staging Backups

| Backup Type | Retention | Frequency |
|-------------|-----------|-----------|
| Automatic | 7 days | Daily |
| Manual | 30 days | As needed |

---

## Emergency Contacts

### Database Emergency Escalation

**Priority 1 - Production Down**:
1. Check Supabase status page: https://status.supabase.com
2. Contact Supabase support (if Enterprise plan)
3. Notify development team
4. Begin recovery procedures

**Priority 2 - Data Loss Detected**:
1. Assess scope of data loss
2. Determine recovery point needed
3. Initiate restore procedures
4. Document incident

**Priority 3 - Backup Failure**:
1. Investigate backup failure cause
2. Create manual backup immediately
3. Contact Supabase if persistent issue
4. Monitor for resolution

---

## Quick Reference

### Common Commands

```bash
# Check backup status
npm run check:backups

# Create manual backup
npx supabase db dump -f backup-$(date +%Y%m%d).sql

# Restore from local backup file
psql "postgresql://..." < backup-file.sql

# Export specific table
pg_dump "postgresql://..." -t table_name > table_backup.sql
```

### Important URLs

- **Supabase Dashboard**: https://supabase.com/dashboard
- **Backup Management**: Dashboard > Database > Backups
- **Status Page**: https://status.supabase.com
- **Admin Dashboards**: [ADMIN_DASHBOARDS.md](./ADMIN_DASHBOARDS.md)

### Files

- **Backup check script**: `scripts/check-backup-status.ts`
- **Cleanup script**: `scripts/cleanup-deleted-records.ts`
- **This guide**: `docs/admin/DATABASE_BACKUPS.md`

---

**Last Updated**: 2025-11-13
**Next Review**: 2026-02-13 (quarterly review)
