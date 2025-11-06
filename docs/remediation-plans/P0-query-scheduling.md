# P0-003: Query Execution Scheduling UI

**Priority**: P0 - Critical  
**Status**: Not Started  
**Gap ID**: P0-003

## Problem Statement

Users cannot schedule recurring query executions through the UI. The database schema exists (`query_schedules` table) but there is no user interface to create, manage, or monitor scheduled queries. Users must manually execute queries repeatedly, which is time-consuming and error-prone.

## Impact

- **User Impact**: Critical - Users must manually execute queries repeatedly
- **Business Impact**: High - Reduces platform automation value
- **Frequency**: High - Users need to monitor queries regularly

## Current State

- Database schema exists: `query_schedules` table (from migration `20251014000000_create_quality_and_generation.sql` or similar)
- Scheduled reports exist but not query execution scheduling
- No UI for creating scheduled queries
- No UI for managing scheduled queries
- No UI for viewing schedule execution history

## Desired State

- Users can create scheduled query executions from query library or execute page
- Users can schedule queries to run daily, weekly, or monthly
- Users can select which providers to use for scheduled executions
- Users can set timezone and specific time for execution
- Users can view all scheduled queries
- Users can enable/disable scheduled queries
- Users can view execution history for scheduled queries
- Users receive notifications when scheduled queries complete

## Solution Approach

1. Create scheduled queries management page
2. Add "Schedule" button to query library and execute page
3. Create schedule creation form
4. Create schedule list view
5. Integrate with existing batch execution system
6. Add cron job or scheduled task handler

## Implementation Steps

1. **Create Scheduled Queries Page**
   - Create `app/dashboard/schedules/page.tsx`
   - Create `components/dashboard/schedules/ScheduledQueriesList.tsx`
   - Display list of scheduled queries with status

2. **Create Schedule Creation Form**
   - Create `components/dashboard/schedules/CreateScheduleForm.tsx`
   - Allow selection of query set or individual queries
   - Allow selection of providers
   - Allow selection of frequency (daily, weekly, monthly)
   - Allow selection of time and timezone
   - Allow setting notifications

3. **Create Server Actions**
   - Add `app/actions/schedules.ts`
   - Functions: `createSchedule`, `updateSchedule`, `deleteSchedule`, `getSchedules`, `getScheduleExecutions`
   - Integrate with `query_schedules` table

4. **Create Schedule Execution Handler**
   - Create API route or worker task to execute scheduled queries
   - Check for due schedules
   - Execute queries using existing batch execution system
   - Update schedule execution history
   - Send notifications if configured

5. **Add Schedule Management UI**
   - Add "Schedule" button to query library
   - Add "Schedule" button to execute page
   - Add schedule status indicators
   - Add enable/disable toggle

6. **Integration with Batch System**
   - Use existing `executeBatch` function
   - Create batch execution from schedule
   - Link batch execution to schedule

## Files to Create

- `app/dashboard/schedules/page.tsx` - Scheduled queries page
- `app/dashboard/schedules/[id]/page.tsx` - Schedule detail page
- `app/actions/schedules.ts` - Schedule server actions
- `components/dashboard/schedules/ScheduledQueriesList.tsx` - Schedule list component
- `components/dashboard/schedules/CreateScheduleForm.tsx` - Schedule creation form
- `components/dashboard/schedules/ScheduleCard.tsx` - Individual schedule card
- `app/api/cron/schedules/route.ts` - Cron endpoint for executing schedules (or worker task)

## Files to Modify

- `app/dashboard/library/[id]/page.tsx` - Add "Schedule" button
- `app/dashboard/execute/page.tsx` - Add "Schedule" button
- `app/dashboard/layout.tsx` - Add "Schedules" to navigation
- `worker/src/index.ts` - Add schedule execution handler (if using worker)

## Dependencies

- Database schema exists (`query_schedules` table)
- Batch execution system exists
- Notification system (if adding notifications)

## Acceptance Criteria

- [ ] Users can create scheduled queries from query library
- [ ] Users can create scheduled queries from execute page
- [ ] Users can select frequency (daily, weekly, monthly)
- [ ] Users can select time and timezone
- [ ] Users can select providers for scheduled execution
- [ ] Users can view all scheduled queries
- [ ] Users can enable/disable scheduled queries
- [ ] Users can delete scheduled queries
- [ ] Scheduled queries execute automatically
- [ ] Execution history is tracked
- [ ] Notifications are sent when configured

## Testing Plan

1. **Unit Tests**
   - Test schedule creation
   - Test schedule update
   - Test schedule deletion
   - Test schedule execution logic

2. **Integration Tests**
   - Test schedule creation from UI
   - Test schedule execution
   - Test execution history tracking

3. **Manual Testing**
   - Create daily schedule
   - Create weekly schedule
   - Create monthly schedule
   - Verify schedules execute at correct time
   - Verify execution history is recorded
   - Test enable/disable functionality

## Effort Estimate

- **Development**: 8-12 hours
- **Testing**: 2-3 hours
- **Total**: 10-15 hours

## Risk Assessment

- **Medium Risk**: Requires cron job or scheduled task system
- **Potential Issues**:
  - Timezone handling complexity
  - Cron job reliability
  - Large number of schedules may impact performance
  - Need to handle schedule conflicts

## Implementation Notes

- Use Vercel Cron Jobs for scheduled execution (if on Vercel)
- Or use Railway worker with scheduled tasks
- Consider using pg-boss for scheduled job queue
- May want to add schedule templates for common patterns
- Consider adding schedule preview (show next N executions)

