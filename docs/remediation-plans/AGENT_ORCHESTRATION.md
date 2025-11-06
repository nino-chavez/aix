# Agent Orchestration Guide

**Purpose**: Guide for orchestrating multiple agents working on parallel remediation streams

## Overview

This document provides a clear protocol for coordinating multiple agents working on different streams simultaneously. It covers assignment, communication, conflict resolution, and stream transitions.

**Quick Start**: See `ORCHESTRATION_EXAMPLE.md` for a step-by-step walkthrough of how agents coordinate in practice.

## Initial Setup

### Step 1: Assign Streams to Agents

**Prompt Template for Agent Assignment**:

```
You are assigned to work on [STREAM_NAME] from the remediation plans.

Your assignment:
- Stream: [Stream Number] - [Stream Name]
- Plans: [List of plans in stream]
- Effort: [X-Y hours]
- Status: Ready for execution

Please:
1. Read `docs/remediation-plans/AGENT_QUICK_START.md`
2. Read `docs/remediation-plans/STREAM_[N]_[NAME].md`
3. Read the individual remediation plans: [list P0-XXX.md files]
4. Confirm you understand your assignment
5. Begin implementation following the execution plan

Coordinate with other agents on shared files:
- Check `docs/remediation-plans/PARALLEL_WORK_STREAMS.md` for conflict resolution
- Notify other agents before modifying shared files
- Use the coordination protocol below
```

### Step 2: Agent Confirmation

Each agent should confirm:
- [ ] Stream assignment understood
- [ ] Documentation read
- [ ] Dependencies checked
- [ ] Ready to start

## Coordination Protocol

### Daily Standup Format

**Each agent reports**:
1. **Stream**: Which stream you're working on
2. **Progress**: What you completed yesterday
3. **Today**: What you're working on today
4. **Blockers**: Any blockers or conflicts
5. **Shared Files**: Any shared files you'll modify today

**Example**:
```
Agent 1 - Stream 1 (Export & Comparison):
- Progress: Completed P0-004 multi-select implementation
- Today: Working on batch export function
- Blockers: None
- Shared Files: Will modify QueryExplorerTable.tsx today
```

### Shared File Modification Protocol

#### Before Modifying a Shared File:

1. **Check Status**: Review `PARALLEL_WORK_STREAMS.md` to see who else modifies this file
2. **Announce Intent**: Post in coordination channel:
   ```
   [AGENT_NAME] - [STREAM_N] - Starting work on [FILE_NAME]
   - Feature: [Brief description]
   - Changes: [What you're adding/modifying]
   - Estimated completion: [Time]
   - Conflicts expected: [Yes/No]
   ```
3. **Wait for Acknowledgment**: Wait 5 minutes for other agents to respond
4. **Coordinate if Needed**: If another agent is working on same file, coordinate:
   - Option A: Work on different sections (preferred)
   - Option B: Sequential work (one completes, then other)
   - Option C: Feature flags for parallel development

#### During Work on Shared File:

1. **Update Status**: Post updates if work extends beyond estimated time
2. **Notify on Completion**: Post when you're done:
   ```
   [AGENT_NAME] - [STREAM_N] - Completed work on [FILE_NAME]
   - Changes: [Summary of changes]
   - PR: [Link if ready]
   ```

#### After Completing Shared File:

1. **Create PR**: Create pull request with clear description
2. **Tag Other Agents**: Tag agents who modify same file for review
3. **Coordinate Merge**: Wait for review before merging if others are working on same file

## Stream Completion & Transition

### When a Stream is Complete

**Agent reports completion**:
```
[AGENT_NAME] - [STREAM_N] - STREAM COMPLETE
- Plans completed: [List]
- PRs created: [Links]
- Tests: [Status]
- Ready for: [Next stream / Review]
```

### Picking a New Stream

**Protocol for Stream Reassignment**:

1. **Check Available Streams**: Review `IMPLEMENTATION_BACKLOG.md` for streams with status "Ready"
2. **Check Dependencies**: Ensure all dependencies are met
3. **Announce Intent**: Post in coordination channel:
   ```
   [AGENT_NAME] - Requesting new stream assignment
   - Completed: [Previous stream]
   - Available streams: [List]
   - Preference: [If any]
   - Ready to start: [Time]
   ```
4. **Get Assignment**: Coordinator assigns next stream
5. **Confirm**: Agent confirms and begins new stream

### Stream Priority Order

**Recommended order for agents picking new streams**:

1. **Stream 3** (Scheduling) - Most independent, good starting point
2. **Stream 1** (Export & Comparison) - P0-002 already done, good momentum
3. **Stream 2** (Sharing & Verification) - Requires coordination with Stream 4
4. **Stream 4** (Reporting) - Most complex, benefits from other streams being done

**Note**: Agents can work on any available stream, but this order minimizes conflicts.

## Conflict Resolution

### Conflict Detection

**Agents detect conflicts when**:
- Two agents announce work on same file simultaneously
- PR review reveals conflicting changes
- Merge conflicts occur

### Conflict Resolution Steps

1. **Identify Conflict**: Clearly state what the conflict is
2. **Check Coordination Doc**: Review `PARALLEL_WORK_STREAMS.md` for resolution strategy
3. **Coordinate Solution**:
   - **Different Sections**: Work on different parts of file (preferred)
   - **Sequential Work**: One completes, then other (if sections overlap)
   - **Feature Flags**: Use flags for parallel development
   - **Separate Branches**: Work in separate branches, merge carefully
4. **Implement Solution**: Follow agreed-upon approach
5. **Verify**: Test that both features work together

### Conflict Resolution Examples

#### Example 1: QueryDetailView.tsx (Stream 2 + Stream 4)

**Conflict**: Both want to add buttons to header

**Resolution**:
- Stream 2: Adds "Share" button (left side of header)
- Stream 4: Adds "Generate Report" button (right side of header)
- **Strategy**: Different button positions, no conflict

#### Example 2: QueryExplorerTable.tsx (Stream 1 + Stream 2)

**Conflict**: Both want to add columns

**Resolution**:
- Stream 1: Adds checkbox column (first column) and compare button (action column)
- Stream 2: Adds verification status badge (status column)
- **Strategy**: Different columns, can coexist

## Communication Channels

### Primary Channel: Coordination Log

**Format**: Markdown file or shared document

**Structure**:
```markdown
## [Date] - Coordination Log

### Agent 1 - Stream 1
- [Time] Starting: QueryExplorerTable.tsx modifications
- [Time] Completed: Multi-select implementation
- [Time] PR: #123

### Agent 2 - Stream 2
- [Time] Starting: QueryDetailView.tsx share button
- [Time] Need coordination: Stream 4 also modifying header
- [Time] Coordinated: Different button positions

### Agent 3 - Stream 3
- [Time] Starting: Schedules page implementation
- [Time] Completed: All new files created
```

### Secondary Channel: PR Comments

- Tag other agents in PRs for shared files
- Use PR comments for coordination
- Request reviews from agents working on same files

## Status Tracking

### Daily Status Update

**Each agent posts daily**:
```markdown
## [Date] - [Agent Name] - Stream [N]

### Completed
- [ ] Task 1
- [ ] Task 2

### In Progress
- [ ] Task 3 (50% complete)

### Blocked
- [ ] Task 4 (waiting on [dependency])

### Next Up
- [ ] Task 5
- [ ] Task 6

### Shared Files
- Modified: [list]
- Will modify: [list]
- Need coordination: [list]
```

### Stream Status Board

**Maintain in `PROGRESS_TRACKING.md`**:

| Stream | Agent | Status | Progress | Blockers |
|--------|-------|--------|----------|----------|
| Stream 1 | Agent 1 | In Progress | 60% | None |
| Stream 2 | Agent 2 | In Progress | 40% | Coordinating with Stream 4 |
| Stream 3 | Agent 3 | Complete | 100% | Ready for new stream |
| Stream 4 | Agent 4 | In Progress | 30% | PDF library setup |

## Agent Handoff Protocol

### When Agent Completes Stream

1. **Update Documentation**:
   - Mark stream as complete in `PROGRESS_TRACKING.md`
   - Update `IMPLEMENTATION_BACKLOG.md`
   - Document any deviations from plan

2. **Create Summary**:
   ```markdown
   ## Stream [N] Completion Summary
   
   **Agent**: [Name]
   **Completed**: [Date]
   **Plans**: [List]
   **Key Changes**: [Summary]
   **PRs**: [Links]
   **Notes**: [Any important notes for next agent]
   ```

3. **Announce Completion**: Post in coordination channel

4. **Request New Stream**: Follow "Picking a New Stream" protocol

### When New Agent Takes Over

1. **Read Stream Documentation**: Review stream-specific document
2. **Review Completed Work**: Check PRs and code changes
3. **Understand Context**: Read coordination log for this stream
4. **Confirm Understanding**: Post confirmation
5. **Begin Work**: Start on next plan in stream

## Best Practices

### For Agents

1. **Communicate Early**: Announce work on shared files before starting
2. **Update Frequently**: Post progress updates daily
3. **Coordinate Proactively**: Don't wait for conflicts to arise
4. **Document Changes**: Update documentation as you work
5. **Test Thoroughly**: Ensure your changes don't break other streams

### For Coordinators

1. **Monitor Conflicts**: Watch for potential conflicts early
2. **Facilitate Coordination**: Help agents resolve conflicts
3. **Track Progress**: Update status board regularly
4. **Reassign Streams**: Assign new streams as agents complete work
5. **Review PRs**: Review shared file PRs carefully

## Example Orchestration Flow

### Day 1: Kickoff

```
Coordinator: Assigns streams to 4 agents
Agent 1: Confirms Stream 1, starts P0-004
Agent 2: Confirms Stream 2, starts database migrations
Agent 3: Confirms Stream 3, starts schedules page
Agent 4: Confirms Stream 4, researches PDF libraries
```

### Day 2: Coordination

```
Agent 1: Announces work on QueryExplorerTable.tsx
Agent 2: Announces work on QueryDetailView.tsx
Agent 3: Completes schedules page (independent)
Agent 4: Coordinates with Agent 2 on QueryDetailView.tsx button placement
```

### Day 3: Stream Completion

```
Agent 3: Completes Stream 3, requests new stream
Coordinator: Assigns Agent 3 to help with Stream 1 (P0-007)
Agent 1: Continues Stream 1, coordinates with Agent 3 on QueryExplorerTable.tsx
```

### Day 4: Final Coordination

```
Agent 1: Completes Stream 1
Agent 2: Completes Stream 2
Agent 4: Completes Stream 4
All: Coordinate final integration and testing
```

## Troubleshooting

### If Agents Conflict

1. **Stop Work**: Both agents pause work on conflicting file
2. **Review Strategy**: Check `PARALLEL_WORK_STREAMS.md` for resolution
3. **Coordinate**: Agree on approach
4. **Resume**: Continue with coordinated approach

### If Stream is Blocked

1. **Identify Blocker**: Clearly state what's blocking
2. **Check Dependencies**: Verify all dependencies are met
3. **Request Help**: Ask coordinator or other agents for help
4. **Consider Reassignment**: If blocked long-term, consider switching streams

### If Agent Needs to Switch Streams

1. **Document Progress**: Update documentation with current state
2. **Create Handoff**: Document what's done and what's next
3. **Announce Switch**: Post in coordination channel
4. **Get New Assignment**: Follow "Picking a New Stream" protocol

## Success Metrics

- [ ] All streams complete without major conflicts
- [ ] Shared files modified without merge conflicts
- [ ] All agents productive and unblocked
- [ ] Clear communication throughout
- [ ] All P0 gaps fixed
- [ ] Code quality maintained

## Quick Reference

### Starting a Stream
1. Read `AGENT_QUICK_START.md`
2. Read stream-specific document
3. Read remediation plans
4. Confirm assignment
5. Begin work

### Working on Shared Files
1. Check who else modifies file
2. Announce intent
3. Wait for acknowledgment
4. Coordinate if needed
5. Work and update status

### Completing a Stream
1. Update documentation
2. Create completion summary
3. Announce completion
4. Request new stream
5. Begin new stream

### Resolving Conflicts
1. Identify conflict
2. Check coordination doc
3. Coordinate solution
4. Implement
5. Verify

