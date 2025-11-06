# How to Orchestrate Multiple Agents

**Purpose**: Simple guide for orchestrating agents working on parallel streams

## Quick Answer

### To Assign an Agent to a Stream

**Use this prompt** (copy from `AGENT_PROMPT_TEMPLATES.md`):

```
You are assigned to work on Stream [N]: [Stream Name] from the remediation plans.

Your assignment:
- Stream: Stream [N] - [Stream Name]
- Plans: [List of plans]
- Effort: [X-Y hours]

Please:
1. Read `docs/remediation-plans/AGENT_QUICK_START.md`
2. Read `docs/remediation-plans/STREAM_[N]_[NAME].md`
3. Read the remediation plans: [list files]
4. Confirm you understand your assignment
5. Begin implementation

Coordinate with other agents:
- Check `COORDINATION_LOG.md` before modifying shared files
- Announce your work in the coordination log
- Follow the protocol in `AGENT_ORCHESTRATION.md`
```

### How Agents Coordinate Themselves

**Simple 3-Step Protocol**:

1. **Before modifying shared file**:
   - Check `COORDINATION_LOG.md`
   - Post: "Starting work on [FILE_NAME]"
   - Wait 5 minutes
   - Start work

2. **During work**:
   - Update status in coordination log
   - Post progress updates

3. **After work**:
   - Mark complete in coordination log
   - Create PR
   - Tag other agents if shared file

### How Agents Pick New Streams

**When agent completes stream**:

1. Update `PROGRESS_TRACKING.md`
2. Post: "Stream [N] complete, requesting new assignment"
3. Coordinator assigns next available stream
4. Agent confirms and begins new stream

## Detailed Process

### Step 1: Initial Assignment

**You (Coordinator)**:
1. Open `AGENT_PROMPT_TEMPLATES.md`
2. Copy the template for the stream you want to assign
3. Fill in the details
4. Send to agent

**Agent receives assignment**:
1. Reads documentation
2. Confirms: "Starting Stream [N], working on [Plan]"
3. Begins work

### Step 2: Daily Coordination

**Each agent** (morning):
1. Checks `COORDINATION_LOG.md`
2. Sees what others are working on
3. Plans their day

**Before modifying shared file**:
1. Posts in `COORDINATION_LOG.md`: "Starting work on [FILE_NAME]"
2. Waits 5 minutes for responses
3. If no conflicts, starts work
4. If conflicts, coordinates solution

**During work**:
1. Updates status in coordination log
2. Posts progress updates
3. Notifies if timeline changes

### Step 3: Stream Completion

**Agent completes stream**:
1. Updates `PROGRESS_TRACKING.md`
2. Posts: "Stream [N] complete"
3. Requests new stream: "Requesting new assignment"

**You (Coordinator)**:
1. Check `IMPLEMENTATION_BACKLOG.md` for available streams
2. Assign next stream to agent
3. Agent confirms and begins

## Example: Two Agents Working Together

### Day 1: Assignment

**You to Agent 1**:
```
You are assigned to Stream 1: Export & Comparison.
Read AGENT_QUICK_START.md and STREAM_1_EXPORT_COMPARISON.md.
Begin with P0-004: Batch Export.
```

**You to Agent 2**:
```
You are assigned to Stream 2: Sharing & Verification.
Read AGENT_QUICK_START.md and STREAM_2_SHARING_VERIFICATION.md.
Begin with database migrations.
```

### Day 2: Agent 1 Needs Shared File

**Agent 1**:
- Checks `COORDINATION_LOG.md` (empty)
- Posts: "Starting work on QueryExplorerTable.tsx"
- Waits 5 minutes (no response)
- Starts work

### Day 3: Agent 2 Needs Same File

**Agent 2**:
- Checks `COORDINATION_LOG.md`
- Sees Agent 1 worked on QueryExplorerTable.tsx yesterday
- Posts: "Starting work on QueryExplorerTable.tsx - adding verification status"
- Checks `PARALLEL_WORK_STREAMS.md`
- Sees: "Different columns, no conflict"
- Starts work (different column, no conflict)

### Day 4: Agent 1 Completes Stream

**Agent 1**:
- Posts: "Stream 1 complete, requesting new stream"
- You assign: "Stream 2, work on P0-008"
- Agent 1 confirms and begins

## Key Documents

### For You (Coordinator)

1. **AGENT_PROMPT_TEMPLATES.md** - Copy prompts to assign agents
2. **PARALLEL_WORK_STREAMS.md** - Understand conflicts and resolution
3. **COORDINATION_LOG.md** - Monitor agent work
4. **PROGRESS_TRACKING.md** - Track overall progress

### For Agents

1. **AGENT_QUICK_START.md** - Get started quickly
2. **AGENT_ORCHESTRATION.md** - Complete coordination protocol
3. **STREAM_[N]_[NAME].md** - Stream-specific details
4. **COORDINATION_LOG.md** - Log their work

## Simple Rules

### For Coordinators

1. **Assign streams** using prompt templates
2. **Monitor** coordination log for conflicts
3. **Reassign** streams as agents complete
4. **Resolve** conflicts if agents can't

### For Agents

1. **Announce** before modifying shared files
2. **Check** coordination log before starting
3. **Update** status as you work
4. **Request** new stream when complete

## Conflict Resolution

### If Two Agents Conflict

1. **Both stop work** immediately
2. **Check** `PARALLEL_WORK_STREAMS.md` for resolution strategy
3. **Coordinate** solution (different sections, sequential, etc.)
4. **Document** resolution in coordination log
5. **Resume** work with coordinated approach

### Common Resolutions

- **Different sections**: Work on different parts of file
- **Sequential**: One completes, then other
- **Feature flags**: Use flags for parallel development
- **Separate functions**: Different functions = no conflict

## Success Checklist

### Daily

- [ ] All agents have assignments
- [ ] Coordination log updated
- [ ] No blocking conflicts
- [ ] Progress tracked

### Weekly

- [ ] Streams completing on schedule
- [ ] Agents productive
- [ ] Conflicts resolved quickly
- [ ] Documentation updated

### Project Complete

- [ ] All P0 gaps fixed
- [ ] All streams complete
- [ ] No merge conflicts
- [ ] Code quality maintained
- [ ] Documentation complete

## Quick Reference

### Assign Agent
→ Use `AGENT_PROMPT_TEMPLATES.md`

### Agent Coordinates
→ Use `COORDINATION_LOG.md`

### Resolve Conflict
→ Check `PARALLEL_WORK_STREAMS.md`

### Track Progress
→ Update `PROGRESS_TRACKING.md`

### Agent Completes
→ Request new stream, assign from `IMPLEMENTATION_BACKLOG.md`

## That's It!

The system is simple:
1. **Assign** agents using prompts
2. **Agents coordinate** via coordination log
3. **Reassign** as streams complete
4. **Resolve** conflicts using documented strategies

See `ORCHESTRATION_EXAMPLE.md` for a detailed walkthrough.

