# Stream 3: Scheduling & Automation

**Agent Assignment**: Agent 3  
**Total Effort**: 8-12 hours  
**Status**: Ready for execution

## Overview

This stream focuses on query execution scheduling and automation. Work is completely independent from other streams.

## Plans in This Stream

### P0-003: Query Execution Scheduling UI
**Status**: Not Started  
**Effort**: 8-12 hours  
**Dependencies**: Database schema exists (`query_schedules` table)

**Files to Create**:
- `app/dashboard/schedules/page.tsx`
- `app/dashboard/schedules/[id]/page.tsx`
- `app/actions/schedules.ts`
- `components/dashboard/schedules/ScheduledQueriesList.tsx`
- `components/dashboard/schedules/CreateScheduleForm.tsx`
- `components/dashboard/schedules/ScheduleCard.tsx`
- `app/api/cron/schedules/route.ts` (or worker task)

**Files to Modify**:
- `app/dashboard/layout.tsx` (add "Schedules" to navigation)
- `app/dashboard/library/[id]/page.tsx` (add "Schedule" button)
- `app/dashboard/execute/page.tsx` (add "Schedule" button)
- `worker/src/index.ts` (optional - schedule execution handler)

**Key Tasks**:
1. Create scheduled queries management page
2. Create schedule creation form
3. Create schedule list view
4. Integrate with batch execution system
5. Add cron job or scheduled task handler
6. Add schedule buttons to library and execute pages

## Coordination Notes

### Complete Independence

This stream has **zero conflicts** with other streams:
- All new files (no shared files)
- Different feature area (scheduling vs export/sharing/reports)
- Can be executed in parallel with all other streams

### Navigation Updates

**app/dashboard/layout.tsx**:
- Add "Schedules" to main navigation
- No conflicts - other streams don't modify navigation

### Integration Points

**Library and Execute Pages**:
- Add "Schedule" button to existing pages
- No conflicts - other streams don't modify these pages
- Button placement: Action buttons area

**Worker Integration**:
- Optional: Add schedule execution handler to worker
- No conflicts - worker is separate service

## Execution Plan

### Day 1: Backend & Server Actions
1. Review existing `query_schedules` schema (30 min)
2. Create schedules.ts server actions (3 hours)
3. Create cron endpoint or worker task (2 hours)
4. Test backend functionality (1 hour)

### Day 2: Frontend Implementation
1. Create schedules page and components (4 hours)
2. Add schedule buttons to library and execute pages (1 hour)
3. Add navigation item (30 min)
4. Test end-to-end workflow (2 hours)
5. Refine and polish (1 hour)

## Success Criteria

- [ ] Users can create scheduled queries
- [ ] Users can view all scheduled queries
- [ ] Users can enable/disable schedules
- [ ] Scheduled queries execute automatically
- [ ] Execution history is tracked
- [ ] No conflicts with other streams

## Dependencies

- Database schema exists (`query_schedules` table)
- Batch execution system (for executing scheduled queries)
- Cron job system (Vercel Cron or Railway worker)

## Blockers

None - stream is ready to execute

## Integration with Existing Systems

### Batch Execution System
- Use existing `executeBatch()` function
- Create batch execution from schedule
- Link batch execution to schedule

### Worker Service
- Optional: Add schedule execution handler
- Check for due schedules
- Execute queries using batch system

## Notes

- This is the most independent stream
- Can be executed completely in parallel
- No coordination needed with other streams
- Good candidate for first implementation

