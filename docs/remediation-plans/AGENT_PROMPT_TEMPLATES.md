# Agent Prompt Templates

**Purpose**: Ready-to-use prompts for assigning agents to streams and coordinating work

## Initial Agent Assignment Prompts

### Template 1: Stream 1 (Export & Comparison)

```
You are assigned to work on Stream 1: Export & Comparison from the remediation plans.

**Your Assignment:**
- Stream: Stream 1 - Export & Comparison
- Agent: Agent 1
- Plans: 
  - P0-002: Export Individual Query Results (✅ COMPLETED - use as reference)
  - P0-004: Batch Export from Query List (4-6 hours)
  - P0-007: Compare Queries Side-by-Side (8-10 hours)
- Total Effort: 12-16 hours
- Status: Ready for execution

**Getting Started:**
1. Read `docs/remediation-plans/AGENT_QUICK_START.md`
2. Read `docs/remediation-plans/STREAM_1_EXPORT_COMPARISON.md`
3. Read the remediation plans:
   - `docs/remediation-plans/P0-export-query-results.md` (reference - already done)
   - `docs/remediation-plans/P0-batch-export.md`
   - `docs/remediation-plans/P0-compare-queries.md`
4. Review `docs/remediation-plans/PARALLEL_WORK_STREAMS.md` for coordination guidelines
5. Confirm you understand your assignment
6. Begin implementation following the execution plan in STREAM_1_EXPORT_COMPARISON.md

**Coordination:**
- You will modify `QueryExplorerTable.tsx` (coordinate with Stream 2 if needed)
- You will modify `analytics.ts` (separate functions, no conflicts expected)
- Check coordination log before modifying shared files

**Success Criteria:**
- Users can select multiple queries and export in batch
- Users can compare 2-5 queries side-by-side
- All features work together

Please confirm you understand and are ready to begin.
```

### Template 2: Stream 2 (Sharing & Verification)

```
You are assigned to work on Stream 2: Sharing & Verification from the remediation plans.

**Your Assignment:**
- Stream: Stream 2 - Sharing & Verification
- Agent: Agent 2
- Plans:
  - P0-006: Share Query Results via Link (6-8 hours)
  - P0-008: Citation Verification Workflow (6-8 hours)
- Total Effort: 12-16 hours
- Status: Ready for execution

**Getting Started:**
1. Read `docs/remediation-plans/AGENT_QUICK_START.md`
2. Read `docs/remediation-plans/STREAM_2_SHARING_VERIFICATION.md`
3. Read the remediation plans:
   - `docs/remediation-plans/P0-share-query-results.md`
   - `docs/remediation-plans/P0-citation-verification.md`
4. Review `docs/remediation-plans/PARALLEL_WORK_STREAMS.md` for coordination guidelines
5. Confirm you understand your assignment
6. Begin implementation following the execution plan in STREAM_2_SHARING_VERIFICATION.md

**Coordination:**
- You will modify `QueryDetailView.tsx` (coordinate with Stream 4 on button placement)
- You will modify `QueryExplorerTable.tsx` (add verification status - different column)
- You will create database migrations (create early, apply sequentially)
- Check coordination log before modifying shared files

**Success Criteria:**
- Users can generate shareable links for queries
- Users can verify citations
- Shared links work without authentication
- Verification status is displayed

Please confirm you understand and are ready to begin.
```

### Template 3: Stream 3 (Scheduling)

```
You are assigned to work on Stream 3: Scheduling & Automation from the remediation plans.

**Your Assignment:**
- Stream: Stream 3 - Scheduling & Automation
- Agent: Agent 3
- Plans:
  - P0-003: Query Execution Scheduling UI (8-12 hours)
- Total Effort: 8-12 hours
- Status: Ready for execution

**Getting Started:**
1. Read `docs/remediation-plans/AGENT_QUICK_START.md`
2. Read `docs/remediation-plans/STREAM_3_SCHEDULING.md`
3. Read the remediation plan:
   - `docs/remediation-plans/P0-query-scheduling.md`
4. Review `docs/remediation-plans/PARALLEL_WORK_STREAMS.md` for coordination guidelines
5. Confirm you understand your assignment
6. Begin implementation following the execution plan in STREAM_3_SCHEDULING.md

**Coordination:**
- This is the most independent stream - all new files
- No shared file conflicts expected
- You can work completely in parallel with other streams
- Add "Schedules" to navigation in `app/dashboard/layout.tsx` (no conflicts)

**Success Criteria:**
- Users can create scheduled queries
- Users can view and manage schedules
- Scheduled queries execute automatically
- Execution history is tracked

Please confirm you understand and are ready to begin.
```

### Template 4: Stream 4 (Reporting)

```
You are assigned to work on Stream 4: Reporting & Client Presentation from the remediation plans.

**Your Assignment:**
- Stream: Stream 4 - Reporting & Client Presentation
- Agent: Agent 4
- Plans:
  - P0-005: Client-Facing Report Generation (12-16 hours)
- Total Effort: 12-16 hours
- Status: Ready for execution

**Getting Started:**
1. Read `docs/remediation-plans/AGENT_QUICK_START.md`
2. Read `docs/remediation-plans/STREAM_4_REPORTING.md`
3. Read the remediation plan:
   - `docs/remediation-plans/P0-client-reports.md`
4. Review `docs/remediation-plans/PARALLEL_WORK_STREAMS.md` for coordination guidelines
5. Confirm you understand your assignment
6. Begin implementation following the execution plan in STREAM_4_REPORTING.md

**Coordination:**
- You will modify `QueryDetailView.tsx` (coordinate with Stream 2 on button placement)
- All report-related files are new (no conflicts)
- Choose PDF library early (react-pdf recommended for MVP)
- Check coordination log before modifying QueryDetailView.tsx

**Success Criteria:**
- Users can generate PDF reports from query results
- Reports are professionally formatted
- Reports can be customized (logo, colors, sections)
- Reports can be downloaded

Please confirm you understand and are ready to begin.
```

## Stream Reassignment Prompt

### When Agent Completes Stream

```
You have completed [STREAM_NAME]. Great work!

**Next Steps:**
1. Update `docs/remediation-plans/PROGRESS_TRACKING.md` with your completion
2. Create a completion summary:
   - What was completed
   - Any deviations from plan
   - PR links
   - Notes for next agent
3. Post completion in coordination channel
4. Request new stream assignment using the template below
```

### Requesting New Stream

```
[AGENT_NAME] - Requesting new stream assignment

**Completed:**
- Stream: [Stream Number] - [Stream Name]
- Plans: [List completed plans]
- PRs: [Links]
- Status: Complete and tested

**Available Streams:**
- Stream 1: Export & Comparison (P0-004, P0-007 remaining)
- Stream 2: Sharing & Verification (P0-006, P0-008)
- Stream 3: Scheduling (P0-003) - COMPLETE
- Stream 4: Reporting (P0-005)

**Preference:** [Any preference or "No preference"]

**Ready to start:** [Immediately / After review / Specific time]

Please assign me to the next available stream.
```

## Coordination Prompts

### Announcing Work on Shared File

```
[AGENT_NAME] - [STREAM_N] - Starting work on [FILE_NAME]

**Feature:** [Brief description]
**Changes:** [What you're adding/modifying]
**Sections:** [Which parts of the file]
**Estimated completion:** [Time]
**Conflicts expected:** [Yes/No - if yes, describe]

**Coordination needed:** [Yes/No]
**Other agents affected:** [List if any]

Please acknowledge if you're also working on this file.
```

### Responding to Coordination Request

```
[AGENT_NAME] - [STREAM_N] - Response to [FILE_NAME] coordination

**Status:** [Also working on it / Not working on it / Will work on it later]
**Timeline:** [When you'll work on it]
**Coordination strategy:** [Different sections / Sequential / Feature flags]
**Agreement:** [Confirm agreement on approach]

Let's coordinate: [Proposed approach]
```

### Completing Shared File Work

```
[AGENT_NAME] - [STREAM_N] - Completed work on [FILE_NAME]

**Changes:** [Summary of changes]
**Sections modified:** [List]
**PR:** [Link]
**Ready for review:** [Yes/No]
**Other agents to review:** [Tag agents]

File is now available for other modifications.
```

## Status Update Prompts

### Daily Status Update

```
## [Date] - [Agent Name] - Stream [N]

### Completed Today
- [ ] Task 1
- [ ] Task 2

### In Progress
- [ ] Task 3 (50% complete)
- [ ] Task 4 (just started)

### Blocked
- [ ] Task 5 (waiting on [dependency/coordination])

### Tomorrow
- [ ] Task 6
- [ ] Task 7

### Shared Files
- **Modified today:** [list]
- **Will modify tomorrow:** [list]
- **Need coordination:** [list]

### Notes
[Any important notes or questions]
```

### Stream Completion Announcement

```
[AGENT_NAME] - [STREAM_N] - STREAM COMPLETE ✅

**Plans completed:**
- [x] P0-XXX: [Plan name]
- [x] P0-YYY: [Plan name]

**PRs created:**
- PR #XXX: [Description]
- PR #YYY: [Description]

**Tests:**
- [x] Unit tests passing
- [x] Integration tests passing
- [x] Manual testing complete

**Documentation:**
- [x] Code documented
- [x] README updated
- [x] Progress tracking updated

**Ready for:**
- [ ] Review
- [ ] New stream assignment
- [ ] Integration testing

**Notes:**
[Any important notes for integration or next agent]
```

## Conflict Resolution Prompts

### Detecting a Conflict

```
[AGENT_NAME] - CONFLICT DETECTED

**File:** [FILE_NAME]
**Conflict:** [Description of conflict]
**Other agent:** [Agent name]
**Issue:** [What the conflict is]

**Proposed resolution:**
- Option 1: [Description]
- Option 2: [Description]
- Option 3: [Description]

**Recommendation:** [Which option and why]

Please coordinate to resolve.
```

### Proposing Conflict Resolution

```
[AGENT_NAME] - Conflict resolution proposal for [FILE_NAME]

**Conflict:** [Brief description]
**Proposed solution:** [Detailed solution]
**Rationale:** [Why this solution]
**Implementation:** [How to implement]
**Timeline:** [When this can be done]

**Agreement needed from:** [Agent names]

Please confirm if this works for you.
```

## Quick Reference Prompts

### "What should I work on next?"

```
Check `docs/remediation-plans/IMPLEMENTATION_BACKLOG.md` for available streams.

Current status:
- Stream 1: [Status] - [Agent]
- Stream 2: [Status] - [Agent]
- Stream 3: [Status] - [Agent]
- Stream 4: [Status] - [Agent]

If your stream is complete, request new assignment using the reassignment prompt.
If your stream has remaining work, continue with the next plan in your stream.
```

### "Who else is working on [FILE_NAME]?"

```
Check `docs/remediation-plans/PARALLEL_WORK_STREAMS.md` - File Conflict Matrix section.

[FILE_NAME] is modified by:
- Stream X: [Agent] - [Feature]
- Stream Y: [Agent] - [Feature]

Coordination strategy: [See coordination doc]

Check coordination log for current work status.
```

### "How do I coordinate with other agents?"

```
1. Check `docs/remediation-plans/AGENT_ORCHESTRATION.md` - Coordination Protocol
2. Announce your work on shared files before starting
3. Wait for acknowledgment
4. Coordinate if conflicts arise
5. Update status as you work

See "Coordination Prompts" section for message templates.
```

## Usage Instructions

1. **Copy the appropriate template** for your situation
2. **Fill in the placeholders** with specific information
3. **Customize as needed** for your specific context
4. **Send to agent** or post in coordination channel
5. **Track responses** and update status accordingly

## Notes

- These templates are starting points - customize as needed
- Use consistent formatting for easy parsing
- Update templates based on what works best for your team
- Keep coordination messages concise but complete

