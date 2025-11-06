# Agent Quick Start Guide

**Purpose**: Quick reference for agents working on parallel remediation streams

## Stream Assignment

Choose your stream based on your assignment:

- **Agent 1** → Stream 1: Export & Comparison
- **Agent 2** → Stream 2: Sharing & Verification  
- **Agent 3** → Stream 3: Scheduling & Automation
- **Agent 4** → Stream 4: Reporting & Client Presentation

## Getting Started

1. **Read Your Stream Document**:
   - Stream 1: `STREAM_1_EXPORT_COMPARISON.md`
   - Stream 2: `STREAM_2_SHARING_VERIFICATION.md`
   - Stream 3: `STREAM_3_SCHEDULING.md`
   - Stream 4: `STREAM_4_REPORTING.md`

2. **Read the Main Coordination Document**:
   - `PARALLEL_WORK_STREAMS.md` - Contains conflict resolution and coordination guidelines

3. **Read Your Remediation Plans**:
   - Each stream document references the specific P0 remediation plans
   - Read the full remediation plan for detailed implementation steps

4. **Check Dependencies**:
   - Verify all dependencies are met
   - Check if any prerequisites are needed

5. **Start Implementation**:
   - Follow the execution plan in your stream document
   - Work on new files first (no conflicts)
   - Coordinate shared file modifications

## Shared Files - Coordination Required

### QueryDetailView.tsx
**Modified by**: Stream 2 (P0-006, P0-008), Stream 4 (P0-005)

**Coordination**:
- Stream 2: Adds "Share" button and citation verify buttons
- Stream 4: Adds "Generate Report" button
- **Resolution**: All buttons in header, different sections
- **Action**: Coordinate button placement if working simultaneously

### QueryExplorerTable.tsx
**Modified by**: Stream 1 (P0-004, P0-007), Stream 2 (P0-008)

**Coordination**:
- Stream 1: Adds multi-select and compare button
- Stream 2: Adds verification status badge
- **Resolution**: Different columns, can coexist
- **Action**: Coordinate column placement

### analytics.ts
**Modified by**: Stream 1 (P0-004), Stream 2 (P0-008)

**Coordination**:
- Stream 1: Adds `exportQueriesBatch()` function
- Stream 2: Adds `verifyCitation()` function
- **Resolution**: Separate functions, no conflicts
- **Action**: No coordination needed

## Conflict Resolution

### If You Encounter a Conflict:

1. **Check PARALLEL_WORK_STREAMS.md** for conflict resolution strategy
2. **Notify Other Agents** working on the same file
3. **Coordinate** button/feature placement
4. **Use Feature Flags** if needed for parallel development
5. **Sequential Implementation** as last resort

### Communication Protocol:

- **Before Starting**: Check if file is being modified by another stream
- **During Work**: Notify if you're modifying a shared file
- **Before PR**: Coordinate PR reviews for shared files
- **After Merge**: Update other agents on changes

## File Modification Strategy

### Phase 1: Independent Work (No Coordination)
Work on:
- New files (components, pages, services)
- New server actions (separate files)
- Database migrations (separate files)
- New routes and pages

### Phase 2: Shared Files (Coordination Needed)
For shared files:
- Check coordination notes in stream document
- Follow conflict resolution strategy
- Coordinate with other agents if needed
- Use separate commits for different features

## Success Checklist

Before marking your stream complete:

- [ ] All plans in stream are implemented
- [ ] All tests pass
- [ ] No merge conflicts with other streams
- [ ] Shared file modifications are coordinated
- [ ] Code follows established patterns
- [ ] Documentation is updated
- [ ] PR is ready for review

## Quick Reference

### Stream 1 (Export & Comparison)
- **Files**: QueryExplorerTable.tsx, QueryComparisonView.tsx
- **Key Feature**: Multi-select and batch export
- **Dependencies**: P0-002 (completed)

### Stream 2 (Sharing & Verification)
- **Files**: QueryDetailView.tsx, sharing components, migrations
- **Key Feature**: Shareable links and citation verification
- **Dependencies**: Database migrations

### Stream 3 (Scheduling)
- **Files**: schedules/* (all new)
- **Key Feature**: Query execution scheduling
- **Dependencies**: Database schema exists
- **Note**: Most independent stream

### Stream 4 (Reporting)
- **Files**: reports/* (all new), QueryDetailView.tsx
- **Key Feature**: PDF report generation
- **Dependencies**: PDF library
- **Note**: Coordinate QueryDetailView button with Stream 2

## Orchestration & Coordination

### How to Coordinate with Other Agents

1. **Read `AGENT_ORCHESTRATION.md`** - Complete coordination protocol
2. **Use `AGENT_PROMPT_TEMPLATES.md`** - Ready-to-use prompts
3. **Update `COORDINATION_LOG.md`** - Log your work on shared files
4. **Follow the protocol** - Announce, coordinate, update

### Key Protocols

**Before modifying shared files:**
1. Check `COORDINATION_LOG.md` for current work
2. Announce your intent in coordination log
3. Wait for acknowledgment (5 minutes)
4. Coordinate if conflicts arise
5. Update status as you work

**When completing a stream:**
1. Update `PROGRESS_TRACKING.md`
2. Post completion announcement
3. Request new stream assignment
4. Begin new stream

**When conflicts occur:**
1. Stop work immediately
2. Check `PARALLEL_WORK_STREAMS.md` for resolution strategy
3. Coordinate solution with other agent
4. Document resolution in coordination log
5. Resume work with coordinated approach

## Questions?

- Check `AGENT_ORCHESTRATION.md` for complete coordination guide
- Check `PARALLEL_WORK_STREAMS.md` for detailed coordination
- Review your stream-specific document for implementation details
- Check remediation plans for acceptance criteria
- Use `AGENT_PROMPT_TEMPLATES.md` for ready-to-use prompts

