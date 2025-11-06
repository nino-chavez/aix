# Orchestration Example: Step-by-Step Walkthrough

**Purpose**: Practical example of how agents coordinate and orchestrate themselves

## Scenario: Two Agents Working in Parallel

**Agent 1**: Working on Stream 1 (Export & Comparison)  
**Agent 2**: Working on Stream 2 (Sharing & Verification)

Both need to modify `QueryDetailView.tsx` at some point.

## Day 1: Initial Assignment

### Step 1: Coordinator Assigns Agents

**Coordinator to Agent 1**:
```
You are assigned to Stream 1: Export & Comparison.
Read AGENT_QUICK_START.md and STREAM_1_EXPORT_COMPARISON.md.
Begin with P0-004: Batch Export from Query List.
```

**Coordinator to Agent 2**:
```
You are assigned to Stream 2: Sharing & Verification.
Read AGENT_QUICK_START.md and STREAM_2_SHARING_VERIFICATION.md.
Begin with database migrations and backend work.
```

### Step 2: Agents Confirm and Start

**Agent 1**:
- Reads documentation
- Confirms: "Starting Stream 1, working on P0-004"
- Begins work on `QueryExplorerTable.tsx` (no conflicts expected)

**Agent 2**:
- Reads documentation
- Confirms: "Starting Stream 2, creating database migrations"
- Begins work on migrations (no conflicts)

## Day 2: Agent 1 Needs Shared File

### Step 3: Agent 1 Announces Intent

**Agent 1 posts in COORDINATION_LOG.md**:
```markdown
### 2025-01-XX - 10:00 AM - Agent 1 - Stream 1

**Action:** Starting
**File:** QueryExplorerTable.tsx
**Feature:** Adding multi-select checkboxes
**Changes:** Adding checkbox column, select all functionality
**Status:** About to start
**Coordination:** None needed (Stream 2 works on different column)
```

**Agent 1**:
- Checks COORDINATION_LOG.md
- Sees no one else is working on QueryExplorerTable.tsx
- Starts work immediately

### Step 4: Agent 1 Completes Work

**Agent 1 updates COORDINATION_LOG.md**:
```markdown
**Action:** Completed
**Status:** Done
**PR:** #101
**Notes:** Multi-select implemented, no conflicts
```

## Day 3: Agent 2 Needs Shared File

### Step 5: Agent 2 Announces Intent

**Agent 2 posts in COORDINATION_LOG.md**:
```markdown
### 2025-01-XX - 2:00 PM - Agent 2 - Stream 2

**Action:** Starting
**File:** QueryDetailView.tsx
**Feature:** Adding share button
**Changes:** Adding "Share" button in header section, right side
**Status:** About to start
**Coordination:** Need to coordinate with Stream 4 on button placement
```

**Agent 2**:
- Checks COORDINATION_LOG.md
- Sees Stream 4 (Agent 4) also modifies QueryDetailView.tsx
- Waits 5 minutes for response

### Step 6: Agent 4 Responds (If Active)

**Agent 4 posts**:
```markdown
### 2025-01-XX - 2:03 PM - Agent 4 - Stream 4

**Response to:** Agent 2's QueryDetailView.tsx coordination

**Status:** Will work on it later (Day 4)
**Coordination strategy:** Different button positions
**Agreement:** You take right side, I'll take left side of header
```

**Agent 2**:
- Sees agreement
- Proceeds with work on right side of header
- Updates status: "In progress"

## Day 4: Agent 1 Completes Stream, Needs New Assignment

### Step 7: Agent 1 Completes Stream 1

**Agent 1 posts**:
```
Agent 1 - Stream 1 - STREAM COMPLETE ✅

Plans completed:
- [x] P0-004: Batch Export from Query List
- [x] P0-007: Compare Queries Side-by-Side

PRs: #101, #102
Tests: All passing
Ready for: New stream assignment
```

### Step 8: Agent 1 Requests New Stream

**Agent 1 posts**:
```
Agent 1 - Requesting new stream assignment

Completed: Stream 1 (Export & Comparison)
Available streams:
- Stream 2: Sharing & Verification (P0-006, P0-008)
- Stream 3: Scheduling (P0-003) - COMPLETE
- Stream 4: Reporting (P0-005)

Preference: Stream 2 (can help with QueryExplorerTable.tsx verification status)
Ready to start: Immediately
```

### Step 9: Coordinator Assigns New Stream

**Coordinator to Agent 1**:
```
You are assigned to Stream 2: Sharing & Verification.
Agent 2 is already working on P0-006 (Share Query Results).
You can work on P0-008 (Citation Verification) which adds verification status to QueryExplorerTable.tsx.
Coordinate with Agent 2 on QueryDetailView.tsx if needed.
```

**Agent 1**:
- Reads Stream 2 documentation
- Confirms: "Starting Stream 2, working on P0-008"
- Begins work on citation verification

## Day 5: Both Agents Work on Same File

### Step 10: Agent 1 Needs QueryExplorerTable.tsx

**Agent 1 posts**:
```markdown
### 2025-01-XX - 9:00 AM - Agent 1 - Stream 2

**Action:** Starting
**File:** QueryExplorerTable.tsx
**Feature:** Adding verification status badge
**Changes:** Adding verification status column
**Status:** About to start
**Coordination:** None needed (different column from Stream 1 work)
```

**Agent 1**:
- Checks COORDINATION_LOG.md
- Sees no current work on QueryExplorerTable.tsx
- Starts work

### Step 11: Agent 2 Needs QueryDetailView.tsx

**Agent 2 posts**:
```markdown
### 2025-01-XX - 10:00 AM - Agent 2 - Stream 2

**Action:** Starting
**File:** QueryDetailView.tsx
**Feature:** Adding citation verify buttons
**Changes:** Adding "Verify" button to each citation card
**Status:** About to start
**Coordination:** Already coordinated with Agent 4 on header buttons
```

**Agent 2**:
- Checks COORDINATION_LOG.md
- Sees previous coordination with Agent 4
- Proceeds (working on citation section, not header)

## Conflict Resolution Example

### Scenario: Both Agents Need Same File Simultaneously

**Agent 1 posts**:
```markdown
### 2025-01-XX - 11:00 AM - Agent 1 - Stream 2

**Action:** Starting
**File:** analytics.ts
**Feature:** Adding verifyCitation function
**Status:** About to start
```

**Agent 2 posts (2 minutes later)**:
```markdown
### 2025-01-XX - 11:02 AM - Agent 2 - Stream 2

**Action:** Starting
**File:** analytics.ts
**Feature:** Adding sharing functions
**Status:** About to start
```

### Resolution

**Agent 1 checks PARALLEL_WORK_STREAMS.md**:
- Sees: "analytics.ts - Separate functions, no conflicts"
- Posts: "No conflict - we're adding different functions. Proceeding."

**Agent 2**:
- Sees Agent 1's response
- Confirms: "Agreed - separate functions. Proceeding."

**Both agents**:
- Work in parallel
- Add their respective functions
- No conflicts (different function names)

## Key Takeaways

### What Works Well

1. **Announce Before Starting**: Prevents conflicts
2. **Check Coordination Log**: See who's working on what
3. **Wait for Acknowledgment**: 5-minute wait catches conflicts
4. **Different Sections**: Work on different parts of same file
5. **Separate Functions**: Different functions in same file = no conflict

### Common Patterns

1. **Independent Work First**: Work on new files, then shared files
2. **Coordinate Early**: Announce intent before starting
3. **Update Status**: Keep coordination log updated
4. **Resolve Quickly**: Address conflicts immediately
5. **Document Everything**: Log all coordination

## Automation Ideas

### Future Enhancements

1. **Automated Conflict Detection**: Script to check if multiple agents modify same file
2. **Status Dashboard**: Real-time view of who's working on what
3. **Auto-Assignment**: System assigns next available stream
4. **Conflict Alerts**: Notify agents when conflicts detected
5. **Progress Tracking**: Automated progress updates

## Simple Protocol Summary

### For Each Agent

1. **Start of Day**: Check COORDINATION_LOG.md
2. **Before Shared File**: Announce intent, wait 5 min
3. **During Work**: Update status
4. **After Work**: Mark complete, create PR
5. **Stream Complete**: Request new assignment

### For Coordinator

1. **Assign Streams**: Use prompt templates
2. **Monitor Log**: Watch for conflicts
3. **Resolve Conflicts**: Help agents coordinate
4. **Reassign Streams**: Assign new streams as agents complete
5. **Track Progress**: Update status board

## Real-World Example Conversation

```
[10:00 AM] Agent 1: "Starting work on QueryExplorerTable.tsx - adding multi-select"
[10:01 AM] Agent 2: "Acknowledged - I'm working on migrations, no conflict"
[10:05 AM] Agent 1: "Multi-select complete, PR #101"

[2:00 PM] Agent 2: "Starting work on QueryDetailView.tsx - adding share button"
[2:01 PM] Agent 4: "I'll work on it tomorrow - you take right side, I'll take left"
[2:02 PM] Agent 2: "Agreed, proceeding"
[3:00 PM] Agent 2: "Share button complete, PR #102"

[Next Day] Agent 1: "Stream 1 complete, requesting new stream"
[Next Day] Coordinator: "Assigned to Stream 2, work on P0-008"
[Next Day] Agent 1: "Starting P0-008, will add verification status to QueryExplorerTable.tsx"
[Next Day] Agent 2: "Acknowledged - different column, no conflict"
```

This simple protocol keeps everyone coordinated and prevents conflicts!

