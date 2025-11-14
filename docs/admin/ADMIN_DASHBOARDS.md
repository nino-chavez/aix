# Admin Dashboards User Guide

## Overview

Two new admin dashboards provide powerful tools for managing deleted content and monitoring rate limit usage.

**Access**: Admin role required for both dashboards

---

## 1. Deleted Items Dashboard

**URL**: `/dashboard/admin/deleted-items`

### Purpose
View and restore content that has been soft-deleted. Items remain recoverable for 90 days before permanent deletion.

### Features

#### **View Deleted Items**
- **Organizations**: Deleted organization records
- **Query Sets**: Deleted query collections
- **API Keys**: Deleted API keys

Each section shows:
- Item name
- Deletion date and time
- Quick restore button

#### **Restore Items**
Click the "Restore" button next to any item to immediately restore it.

**Restoration Process:**
1. Click "Restore" button
2. Item is restored with all original data intact
3. Item disappears from deleted items list
4. Item reappears in its original location (Library, Settings, etc.)

#### **Stats Overview**
Top of page shows:
- Total deleted organizations
- Total deleted query sets
- Total deleted API keys

### Retention Policy
- **Retention Period**: 90 days
- **Automatic Cleanup**: Records older than 90 days are permanently deleted
- **Manual Cleanup**: Run `npm run cleanup:deleted` to manually purge old records

### Common Tasks

#### Restore an Accidentally Deleted Query Set
1. Navigate to `/dashboard/admin/deleted-items`
2. Scroll to "Deleted Query Sets" section
3. Find the query set by name
4. Click "Restore"
5. Verify it appears in `/dashboard/library`

#### Check Deletion History
1. Navigate to deleted items dashboard
2. Review deletion dates in each section
3. Items approaching 90 days show urgency

---

## 2. Rate Limit Monitoring Dashboard

**URL**: `/dashboard/admin/rate-limits`

### Purpose
Monitor rate limit usage across the platform to identify abuse, adjust limits, and ensure system health.

### Features

#### **Summary Cards**
Top row shows real-time stats:
- **Total Requests**: Hourly/daily request count across all actions
- **Active Users**: Number of unique users making rate-limited requests
- **Violations (24h)**: Users who exceeded rate limits in last 24 hours
- **High Usage Actions**: Actions with >70% limit usage

#### **Rate Limit Usage by Action**
Interactive section showing usage for each rate-limited action:

**Actions Monitored:**
- Organization Creation (3/hour, 10/day)
- API Key Creation (5/hour, 20/day)
- Query Execution (100/hour, 1000/day)

**For Each Action:**
- Progress bar showing current usage
- Percentage of limit used
- Actual count vs. limit (e.g., "47/100 requests")
- Color-coded status:
  - 🟢 Green: <70% usage (healthy)
  - 🟡 Yellow: 70-90% usage (monitor)
  - 🔴 Red: >90% usage (critical)

**View Toggle:**
- **Hourly**: Shows usage in last hour
- **Daily**: Shows usage in last 24 hours

#### **Top Users**
Lists users with highest activity in last 24 hours:
- User email
- Total request count
- Breakdown by action type

**Use Cases:**
- Identify power users
- Detect potential abuse
- Understand usage patterns

#### **Violations Alert**
Red-highlighted section appears when users exceed limits:
- User email
- Action that was rate limited
- How much over limit (e.g., "7/5 hourly")
- Which limit exceeded (hourly or daily)

**Violation Response:**
1. Review user's activity patterns
2. Check if legitimate use case
3. If abuse: Contact user or block
4. If legitimate: Consider raising limits

#### **Recent Activity**
Chronological feed of recent rate-limited actions:
- User email
- Action performed
- IP address
- Timestamp

---

## Common Admin Tasks

### Task 1: Investigate Rate Limit Violation
1. Navigate to `/dashboard/admin/rate-limits`
2. Check "Violations (24h)" card
3. If violations exist, scroll to "Violations" section
4. Note user email and action
5. Review "Recent Activity" for pattern
6. If suspicious, run monitoring query:
   ```sql
   -- See docs/monitoring/rate-limit-queries.sql Query #5
   ```

### Task 2: Adjust Rate Limits for Legitimate High Usage
See: [Adjusting Rate Limits](#adjusting-rate-limits) below

### Task 3: Monthly Deleted Items Cleanup
```bash
# View records older than 90 days
npm run cleanup:deleted 90

# Or custom retention (e.g., 30 days)
npm run cleanup:deleted 30
```

### Task 4: Weekly Rate Limit Review
**Recommended Weekly Review:**
1. Check for new violations
2. Review top users for trends
3. Verify no suspicious activity
4. Adjust limits if needed

---

## Adjusting Rate Limits

If legitimate users are consistently hitting limits, adjust in code:

**File**: `lib/database/rate-limit.ts`

```typescript
export const RATE_LIMIT_CONFIG = {
  api_key_creation: {
    hourlyLimit: 5,   // ← Increase if users need more
    dailyLimit: 20,   // ← Increase if users need more
  },
  query_execution: {
    hourlyLimit: 100,  // ← Increase for power users
    dailyLimit: 1000,  // ← Increase for heavy usage
  },
};
```

**After Adjusting:**
1. Save file
2. Commit changes
3. Push to deploy (auto-deploys to production)
4. Monitor for 24 hours to verify

**Recommendations:**
- Increase incrementally (e.g., 5 → 10, not 5 → 50)
- Monitor for abuse after increasing
- Document reason for increase in commit

---

## Troubleshooting

### "Access Denied" Error
**Cause**: Non-admin user trying to access dashboard

**Solution**: Verify user has admin role:
```sql
SELECT role FROM organization_members
WHERE user_id = 'USER_ID';
```

### Deleted Items Not Appearing
**Causes**:
1. Item deleted more than 90 days ago (permanently purged)
2. Item was hard-deleted (bypassed soft delete)
3. Wrong organization context

**Debug**:
```sql
-- Check for deleted items
SELECT * FROM query_sets
WHERE deleted_at IS NOT NULL
ORDER BY deleted_at DESC;
```

### Rate Limit Data Not Showing
**Causes**:
1. No recent rate-limited activity
2. Rate limit system error

**Debug**:
```sql
-- Check for recent rate limit logs
SELECT * FROM rate_limit_log
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

---

## Best Practices

### Security
- ✅ Only grant admin access to trusted users
- ✅ Review deleted items weekly
- ✅ Monitor rate limits for abuse
- ✅ Keep audit logs for restoration actions

### Performance
- ✅ Run cleanup script monthly
- ✅ Monitor rate_limit_log table size
- ✅ Archive old data if needed

### Monitoring
- ✅ Review rate limit dashboard weekly
- ✅ Set up alerts for high violation counts
- ✅ Track trends over time
- ✅ Document any limit adjustments

---

## Quick Reference

### URLs
- Deleted Items: `/dashboard/admin/deleted-items`
- Rate Limits: `/dashboard/admin/rate-limits`

### Commands
```bash
# Cleanup old deleted records
npm run cleanup:deleted

# Custom retention period
npm run cleanup:deleted 30
```

### Files
- Rate limit config: `lib/database/rate-limit.ts`
- Soft delete config: `lib/database/soft-delete.ts`
- Monitoring queries: `docs/monitoring/rate-limit-queries.sql`

### Support
- Database docs: `docs/database/soft-delete.md`, `docs/database/rate-limiting.md`
- Admin guides: `docs/admin/`
- Monitoring: `docs/monitoring/`
