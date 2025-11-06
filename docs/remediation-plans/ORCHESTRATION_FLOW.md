# Orchestration Flow: Visual Guide

**Purpose**: Simple visual guide to agent orchestration flow

## Agent Lifecycle

```
┌─────────────────────────────────────────────────────────────┐
│                    AGENT ASSIGNMENT                          │
│  Coordinator assigns stream using AGENT_PROMPT_TEMPLATES.md  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    AGENT CONFIRMS                            │
│  - Reads documentation                                       │
│  - Confirms assignment                                       │
│  - Ready to start                                            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    WORK ON STREAM                            │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │  Phase 1: Independent Work                         │    │
│  │  - New files (no conflicts)                        │    │
│  │  - New components                                  │    │
│  │  - Database migrations                             │    │
│  └────────────────────────────────────────────────────┘    │
│                       │                                      │
│                       ▼                                      │
│  ┌────────────────────────────────────────────────────┐    │
│  │  Phase 2: Shared Files                             │    │
│  │  1. Check COORDINATION_LOG.md                      │    │
│  │  2. Announce intent                                │    │
│  │  3. Wait 5 min for acknowledgment                  │    │
│  │  4. Coordinate if needed                           │    │
│  │  5. Work and update status                         │    │
│  └────────────────────────────────────────────────────┘    │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    STREAM COMPLETE?                          │
│  - All plans in stream done?                                │
│  - Tests passing?                                           │
│  - PRs created?                                             │
└──────┬──────────────────────────────────────┬───────────────┘
       │                                      │
       │ NO                                   │ YES
       │                                      │
       ▼                                      ▼
┌──────────────┐              ┌──────────────────────────────┐
│ Continue     │              │ REQUEST NEW STREAM            │
│ working on   │              │ - Update PROGRESS_TRACKING.md │
│ current      │              │ - Post completion             │
│ stream       │              │ - Request assignment          │
└──────────────┘              └──────────────┬───────────────┘
                                             │
                                             ▼
                              ┌──────────────────────────────┐
                              │ COORDINATOR ASSIGNS           │
                              │ - Check available streams     │
                              │ - Assign next stream          │
                              │ - Agent confirms              │
                              └──────────────┬───────────────┘
                                             │
                                             ▼
                              ┌──────────────────────────────┐
                              │ START NEW STREAM              │
                              │ (Back to "WORK ON STREAM")    │
                              └──────────────────────────────┘
```

## Shared File Coordination Flow

```
┌─────────────────────────────────────────────────────────────┐
│           AGENT WANTS TO MODIFY SHARED FILE                  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              CHECK COORDINATION_LOG.md                       │
│  - Is anyone else working on this file?                     │
│  - What are they doing?                                     │
└──────┬──────────────────────────────────────┬───────────────┘
       │                                      │
       │ NO ONE                               │ SOMEONE ELSE
       │                                      │
       ▼                                      ▼
┌──────────────┐              ┌──────────────────────────────┐
│ ANNOUNCE     │              │ COORDINATE                    │
│ INTENT       │              │ - Check PARALLEL_WORK_        │
│ - Post in    │              │   STREAMS.md                  │
│   log        │              │ - Different sections?         │
│ - Wait 5 min │              │ - Sequential work?            │
│ - Start work │              │ - Feature flags?              │
└──────────────┘              └──────────────┬───────────────┘
                                             │
                                             ▼
                              ┌──────────────────────────────┐
                              │ AGREE ON APPROACH             │
                              │ - Document in log             │
                              │ - Proceed with plan           │
                              └──────────────┬───────────────┘
                                             │
                                             ▼
                              ┌──────────────────────────────┐
                              │ WORK IN PARALLEL              │
                              │ - Different sections          │
                              │ - Or sequential               │
                              └──────────────────────────────┘
```

## Conflict Resolution Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    CONFLICT DETECTED                         │
│  - Two agents want same file                                │
│  - Merge conflict occurs                                    │
│  - PR review reveals conflict                               │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              STOP WORK IMMEDIATELY                           │
│  - Both agents pause                                        │
│  - Don't continue until resolved                            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│         CHECK PARALLEL_WORK_STREAMS.md                       │
│  - What's the resolution strategy?                          │
│  - Different sections?                                      │
│  - Sequential work?                                         │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              COORDINATE SOLUTION                             │
│  Option 1: Different sections (preferred)                   │
│  Option 2: Sequential work                                  │
│  Option 3: Feature flags                                    │
│  Option 4: Separate branches                                │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              DOCUMENT RESOLUTION                             │
│  - Post in COORDINATION_LOG.md                              │
│  - Both agents agree                                        │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              RESUME WORK                                     │
│  - Follow agreed approach                                   │
│  - Update status as you work                                │
└─────────────────────────────────────────────────────────────┘
```

## Daily Workflow

### Morning Routine
```
1. Check COORDINATION_LOG.md
   └─> See what others are working on

2. Plan your day
   └─> What files will you modify?
   └─> Any shared files?

3. Announce shared file work
   └─> Post in coordination log
   └─> Wait for acknowledgment
```

### During Work
```
1. Work on independent files
   └─> No coordination needed

2. Work on shared files
   └─> Update status in log
   └─> Coordinate if needed

3. Update progress
   └─> Mark tasks complete
   └─> Update status board
```

### End of Day
```
1. Update COORDINATION_LOG.md
   └─> Mark completed work
   └─> Update status

2. Post daily status
   └─> What you completed
   └─> What's next
   └─> Any blockers

3. Check for conflicts
   └─> Review coordination log
   └─> Resolve any issues
```

## Stream Transition Flow

```
┌─────────────────────────────────────────────────────────────┐
│              AGENT COMPLETES STREAM                          │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              UPDATE DOCUMENTATION                            │
│  - Mark stream complete in PROGRESS_TRACKING.md             │
│  - Update IMPLEMENTATION_BACKLOG.md                         │
│  - Create completion summary                                │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              POST COMPLETION                                 │
│  - Announce in coordination channel                         │
│  - List completed plans                                     │
│  - Share PR links                                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              REQUEST NEW STREAM                              │
│  - Check available streams                                  │
│  - Post request with preference                             │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              COORDINATOR ASSIGNS                             │
│  - Reviews available streams                                │
│  - Assigns based on priority/preference                     │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              AGENT CONFIRMS                                  │
│  - Reads new stream documentation                            │
│  - Confirms assignment                                      │
│  - Begins new stream                                        │
└─────────────────────────────────────────────────────────────┘
```

## Key Principles

### 1. Announce Before Acting
- Always announce before modifying shared files
- Wait for acknowledgment
- Prevents conflicts

### 2. Check Before Starting
- Check coordination log first
- See who's working on what
- Coordinate proactively

### 3. Update Frequently
- Update status as you work
- Keep others informed
- Document decisions

### 4. Resolve Quickly
- Address conflicts immediately
- Don't let them fester
- Document resolutions

### 5. Communicate Clearly
- Be specific about changes
- State timelines
- Ask for help when needed

## Simple Rules

1. **Before shared file**: Announce → Wait → Coordinate → Work
2. **During work**: Update status regularly
3. **After work**: Mark complete, create PR
4. **Stream complete**: Update docs → Announce → Request new
5. **Conflict**: Stop → Check → Coordinate → Resume

## Tools

- **COORDINATION_LOG.md**: Real-time coordination
- **PROGRESS_TRACKING.md**: Overall progress
- **PARALLEL_WORK_STREAMS.md**: Conflict resolution
- **AGENT_PROMPT_TEMPLATES.md**: Ready-to-use prompts
- **Stream docs**: Implementation details

## Success Indicators

✅ All agents productive  
✅ No blocking conflicts  
✅ Clear communication  
✅ Shared files modified smoothly  
✅ Streams complete on time  
✅ Code quality maintained  

