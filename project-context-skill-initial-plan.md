# Project Context Skill --- Initial Design Plan

## Purpose

Create an agent-agnostic **project context skill** that maintains
durable project knowledge across sessions while minimizing the amount of
context that must be loaded for any individual task.

The core design is **progressive context disclosure**:

1.  Maintain a very small context index.
2.  Read the index at the start of a session or task.
3.  Use the index to identify the smallest relevant set of
    subject-specific context files.
4.  Load only those files.
5.  After work is performed, extract durable knowledge and update the
    appropriate context.
6.  Keep context files synthesized and current rather than allowing them
    to become chronological logs.

The skill should work initially with ordinary Markdown files and
filesystem operations, without requiring embeddings, a vector database,
or an MCP server. The same conceptual model should be capable of
supporting a more sophisticated transactional file service or MCP
implementation later.

------------------------------------------------------------------------

## Problem

Agents frequently lose important project context between sessions.
Existing approaches usually fall into one of two categories:

-   **No persistent context:** each session must reconstruct project
    state from source code, chat history, issue trackers, documentation,
    or the user.
-   **Load-all persistent context:** a set of memory files is
    maintained, but every file is loaded at session startup.

The first approach wastes reasoning and user time. The second eventually
wastes tokens and pollutes the active context with information unrelated
to the current task.

A better system should answer two separate questions:

1.  **What durable information should be persisted?**
2.  **What is the minimum sufficient subset of that information required
    for the current task?**

The second question is effectively a **context-routing problem**.

------------------------------------------------------------------------

## Design Goals

The skill should:

-   Preserve important project knowledge across independent sessions and
    agents.
-   Minimize tokens consumed reconstructing project state.
-   Support progressive disclosure of context.
-   Track not only what was done, but why.
-   Preserve decisions and the history of significant pivots.
-   Record discoveries that should affect future reasoning.
-   Record known issues and limitations.
-   Explicitly record work that is intentionally not being done.
-   Distinguish deferred work from rejected or out-of-scope work.
-   Track unresolved questions.
-   Track concrete next actions.
-   Maintain current project goals and success criteria.
-   Prevent agents from repeatedly proposing previously rejected
    approaches.
-   Prevent agents from "fixing" intentional omissions.
-   Keep context synthesized rather than accumulating an unbounded
    activity log.
-   Be usable by multiple agent systems.
-   Remain understandable and editable by humans.
-   Allow the storage mechanism to evolve independently from the
    information model.

------------------------------------------------------------------------

## Non-Goals for the Initial Version

The initial implementation does not need:

-   A vector database.
-   Semantic embeddings.
-   A graph database.
-   An MCP server.
-   A dedicated database.
-   Automatic ingestion of every project event.
-   A complete historical audit log.
-   Replacement of source-control history.
-   Replacement of an issue tracker.
-   Replacement of architecture documentation.

Those mechanisms may become useful later, but the first version should
establish the **information model, lifecycle, and retrieval behavior**
before adding infrastructure.

------------------------------------------------------------------------

# Core Concept: Progressive Context Disclosure

Instead of loading all persistent project memory into every session,
maintain a small index that describes where relevant knowledge lives.

A possible structure:

``` text
.context/
├── INDEX.md
├── goals.md
├── current.md
├── decisions.md
├── tasks.md
└── topics/
    ├── architecture.md
    ├── persistence.md
    ├── observability.md
    ├── deployment.md
    └── ...
```

Only `INDEX.md` should normally be mandatory at initialization.

The agent should then:

``` text
read INDEX.md
      │
      ▼
understand current task
      │
      ▼
identify relevant context areas
      │
      ▼
load only referenced files
      │
      ▼
perform task
```

The governing rule should be approximately:

> Read the context index first. Determine which referenced context is
> relevant to the current task. Load only the minimum sufficient context
> required to perform the work correctly. Do not load unrelated context
> speculatively.

This differs importantly from systems such as traditional Memory Bank
configurations that instruct an agent to load every memory file at the
beginning of every task.

------------------------------------------------------------------------

# Proposed Information Model

The context system should distinguish several types of durable
knowledge.

## Goals

Desired project outcomes and success conditions.

Examples:

-   Product or technical objectives.
-   Current milestone.
-   Performance targets.
-   Compatibility requirements.
-   Definition of success.

Goals may change and therefore should retain important information about
pivots.

------------------------------------------------------------------------

## Current State

A concise description of where the project currently stands.

This is not a work log.

It should answer questions such as:

-   What currently works?
-   What is actively being worked on?
-   What is blocked?
-   What recently changed that materially affects ongoing work?
-   What are the immediate next steps?

This file should generally be one of the highest-value context sources.

------------------------------------------------------------------------

## Decisions

Authoritative choices that affect future work.

Examples:

-   Architecture choices.
-   Technology selections.
-   API conventions.
-   Storage models.
-   Operational policies.
-   Deliberate implementation constraints.

A decision should normally include:

``` markdown
## DEC-027 — Move persistent state to Postgres

Status: active
Date: 2026-08-18
Supersedes: DEC-014

### Decision

Use Postgres for persistent state.

### Rationale

...

### Consequences

...

### Related Context

- topics/persistence.md
- DEC-014
```

------------------------------------------------------------------------

## Pivots and Superseded Decisions

Significant decisions should generally be **superseded rather than
silently rewritten**.

Example:

``` markdown
## DEC-014 — Use SQLite for local state

Status: superseded
Date: 2026-07-12
Superseded-by: DEC-027

### Decision

Use SQLite as the local persistence mechanism.

### Rationale

...
```

Then:

``` markdown
## DEC-027 — Move persistent state to Postgres

Status: active
Date: 2026-08-18
Supersedes: DEC-014

### Decision

Use Postgres for persistent state.

### Rationale

...
```

This preserves both:

-   the current authoritative decision, and
-   enough historical reasoning to prevent future agents from
    unknowingly repeating abandoned approaches.

Not every minor implementation change needs a decision record. The skill
should distinguish **durable reasoning** from ordinary code churn.

------------------------------------------------------------------------

## Discoveries

Facts learned during implementation, investigation, testing, incidents,
or experimentation that should influence future work.

Examples:

-   An API behaves differently than its documentation suggests.
-   A library has an undocumented limitation.
-   A performance bottleneck is caused by a specific subsystem.
-   A previously suspected root cause has been disproven.
-   A compatibility assumption was incorrect.

Discoveries should be incorporated into relevant subject context rather
than existing indefinitely as disconnected notes.

------------------------------------------------------------------------

## Issues

Known problems, limitations, inconsistencies, risks, or defects.

An issue should distinguish whether it is:

-   unresolved,
-   mitigated,
-   accepted,
-   deferred,
-   resolved, or
-   no longer applicable.

The context system does not need to replace an issue tracker. It should
preserve issues that materially affect reasoning about the project.

Where appropriate, it can point to an external issue ID.

------------------------------------------------------------------------

## Non-Goals

Things deliberately outside the project's scope.

This is particularly important for agents.

Without explicit non-goals, an agent may interpret an intentional
omission as unfinished work and attempt to implement it.

Examples:

``` markdown
## Non-Goals

- Supporting Windows in the initial release.
- Providing automatic schema migrations.
- Building a web UI for configuration.
```

------------------------------------------------------------------------

## Deferred Work

Work that is valid but deliberately postponed.

This is different from a non-goal.

Example:

``` markdown
### Semantic context retrieval

Status: deferred

The Markdown index is sufficient for the initial implementation.
Embedding-based retrieval should be reconsidered only if the context
directory becomes too large for deterministic routing.
```

------------------------------------------------------------------------

## Tasks / Next Actions

Concrete work that remains to be performed.

Tasks should ideally have lifecycle states rather than merely
accumulating.

Possible states:

``` text
open
in-progress
blocked
deferred
completed
cancelled
superseded
```

The overall system should exert pressure toward **terminal disposition**
rather than allowing an ever-growing list of ambiguous TODOs.

Terminal states might include:

``` text
completed
cancelled
rejected
superseded
accepted-as-is
```

An external issue tracker may remain authoritative for implementation
work. The context skill should preserve tasks when they are important to
understanding what should happen next.

------------------------------------------------------------------------

## Open Questions

Unresolved questions that materially affect future work.

Examples:

-   Does the filesystem abstraction guarantee atomic rename?
-   Should subject files be generated dynamically or explicitly
    registered?
-   How should simultaneous agents reconcile context changes?

Questions should eventually be:

-   answered,
-   converted into tasks,
-   explicitly deferred, or
-   determined irrelevant.

------------------------------------------------------------------------

# Context Files Should Be Synthesized Knowledge

A critical design principle is that context files must **not degrade
into chronological work logs**.

Avoid:

``` text
July 17: Tried X.
July 18: Changed Y.
July 19: Bob discovered Z.
July 20: Changed X again.
```

Prefer:

``` markdown
## Authentication Architecture

### Current Approach

JWT access tokens with server-side refresh sessions.

### Rationale

...

### Previous Approach

Stateless refresh tokens were abandoned because ...

### Relevant Decisions

- DEC-018
- DEC-031

### Known Limitation

Session invalidation currently requires ...
```

The context system should behave more like a **materialized view of
accumulated project knowledge** than a diary.

Historical information should remain only when it affects future
reasoning, explains the current state, or prevents repetition of a known
dead end.

Detailed chronological history already belongs in systems such as:

-   Git history,
-   issue trackers,
-   pull requests,
-   incident records,
-   chat history,
-   experiment logs.

The context layer should synthesize those facts into useful project
knowledge.

------------------------------------------------------------------------

# The Index

`INDEX.md` is the key to minimizing token usage.

It should be:

-   small,
-   stable,
-   easy for an agent to scan,
-   descriptive enough to support routing,
-   updated when the topology of project knowledge changes.

Example:

``` markdown
# Project Context Index

## Goals

Current project objectives and success criteria.

→ goals.md

## Current State

Current implementation state, active work, blockers, and immediate next steps.

→ current.md

## Decisions

Authoritative architectural and implementation decisions, including superseded decisions.

→ decisions.md

## Tasks

Important open, blocked, and deferred work.

→ tasks.md

## Subject Context

### Architecture

System boundaries, major components, interfaces, and architectural constraints.

→ topics/architecture.md

### Persistence

Storage architecture, consistency model, experiments, and known limitations.

→ topics/persistence.md

### Observability

Telemetry, metrics, tracing, SLOs, and alerting.

→ topics/observability.md

### Deployment

Runtime environment, deployment process, infrastructure constraints, and rollback behavior.

→ topics/deployment.md
```

The descriptions are important: they allow the agent to decide whether a
file is relevant **without first opening it**.

------------------------------------------------------------------------

# Context Routing

The skill should explicitly define a retrieval procedure.

## Session / Task Start

``` text
1. Read INDEX.md.
2. Understand the requested task.
3. Identify which context domains could materially affect the task.
4. Load the smallest sufficient set of referenced context files.
5. Re-evaluate after reading them.
6. Load additional context only when an unresolved dependency requires it.
```

This creates recursive progressive disclosure:

``` text
INDEX
  │
  ├── architecture
  │      │
  │      └── points to protocol details if needed
  │
  └── persistence
         │
         └── points to consistency details if needed
```

The system therefore does not need to assume that all context can be
predicted at the first routing step.

------------------------------------------------------------------------

# Context Update Lifecycle

At meaningful points during or after work, the skill should determine
whether durable project knowledge changed.

Conceptually:

``` text
perform work
    │
    ▼
inspect outcome
    │
    ▼
extract durable changes
    │
    ├── goal changed?
    ├── decision made?
    ├── decision superseded?
    ├── discovery made?
    ├── issue identified/resolved?
    ├── non-goal established?
    ├── work deferred?
    ├── task created/completed?
    └── question answered/created?
    │
    ▼
update appropriate subject context
    │
    ▼
update current state
    │
    ▼
update INDEX if context topology changed
```

Not every operation should cause a context update.

The test should be approximately:

> Would another competent agent working on this project later make a
> materially better decision if it knew this?

If not, the information probably does not belong in durable context.

------------------------------------------------------------------------

# Context Compaction

Even subject files will eventually grow.

The skill should periodically compact them.

Compaction should:

-   remove obsolete implementation detail,
-   merge duplicate discoveries,
-   convert sequences of events into current-state summaries,
-   retain relevant rationale,
-   retain important rejected alternatives,
-   preserve unresolved problems,
-   preserve references to authoritative external artifacts,
-   remove completed tasks that no longer affect reasoning.

Compaction must not silently erase information needed to understand an
active decision.

------------------------------------------------------------------------

# Subject File Creation

Subject files should not require a rigid universal taxonomy.

The initial files might be:

``` text
architecture
persistence
observability
deployment
```

But a different project may need:

``` text
hardware
firmware
protocol
mechanical-design
experiments
```

The skill should create a new subject file when:

1.  a coherent domain of durable context emerges,
2.  it is likely to be relevant independently from other context, and
3.  separating it improves retrieval precision.

Avoid creating excessively granular files, because that merely transfers
the context problem into an index-navigation problem.

------------------------------------------------------------------------

# References and Relationships

Context records should be able to point to related information.

Useful relationships include:

``` text
supersedes
superseded-by
depends-on
blocks
blocked-by
related-to
derived-from
implements
contradicts
resolves
```

The initial Markdown implementation can represent these simply.

Example:

``` markdown
Status: active
Supersedes: DEC-014
Related:
- ISSUE-008
- topics/persistence.md
```

A future implementation could turn these relationships into an explicit
graph without changing the semantic model.

------------------------------------------------------------------------

# Multiple Agents and Concurrent Sessions

The context design should assume that multiple sessions or agents may
operate on the same project.

This creates several problems:

-   stale reads,
-   simultaneous edits,
-   conflicting decisions,
-   one agent overwriting another's context update,
-   tasks being completed while another agent still sees them as open.

The initial filesystem implementation should at minimum recognize this
limitation.

A later transactional editing layer should support optimistic
concurrency:

``` text
read file
   │
   ▼
record version/hash
   │
   ▼
prepare modification
   │
   ▼
commit only if version/hash unchanged
   │
   ├── unchanged → commit
   │
   └── changed → conflict/re-read/reconcile
```

This is especially important if the context skill becomes shared
infrastructure across spawned agents.

The context model itself should therefore avoid assuming single-threaded
operation.

------------------------------------------------------------------------

# Potential Skill Operations

A reusable skill could expose conceptual operations such as:

## initialize

Create the context directory and initial index.

## route

Given the current task, determine which context files should be read.

## read-context

Read the selected context.

## update-context

Incorporate newly established durable information.

## record-decision

Create or supersede a decision.

## record-discovery

Persist a discovery and integrate it into the appropriate subject
context.

## record-issue

Record a durable known problem or limitation.

## defer

Explicitly mark work as valid but postponed.

## exclude

Record a non-goal or deliberately omitted work.

## task

Create, transition, or close an important context-level task.

## compact

Rewrite accumulated context into a smaller synthesized representation.

## validate

Check the context directory for inconsistencies such as:

-   active decisions that mutually contradict,
-   dangling references,
-   superseded decisions still presented as authoritative,
-   completed tasks listed as next actions,
-   missing subject files,
-   index entries pointing to nonexistent files,
-   context files not reachable from the index.

These need not necessarily become literal commands. They represent the
behavioral capabilities the skill should define.

------------------------------------------------------------------------

# Relationship to Existing Systems

## Cline Memory Bank

Cline's Memory Bank is probably the closest established pattern.

It commonly uses files such as:

``` text
projectbrief.md
productContext.md
activeContext.md
systemPatterns.md
techContext.md
progress.md
```

Useful ideas to borrow:

-   Markdown-based durable memory.
-   Explicit active context.
-   Separation of project concerns.
-   Agent-maintained project knowledge.

Primary limitation for this design:

Traditional Memory Bank instructions often direct the agent to read the
entire Memory Bank at task initialization.

That does not scale well with project size.

The proposed skill instead makes **context selection and routing a
first-class responsibility**.

Reference:

-   Cline Memory Bank documentation:
    https://www.mintlify.com/cline/cline/features/memory-bank
-   Cline prompts/rules:
    https://github.com/cline/prompts/blob/main/.clinerules/memory-bank.md

------------------------------------------------------------------------

## MCP Memory Bank Implementations

Projects such as `cline-mcp-memory-bank` move persistent memory behind
MCP resources and expose concepts such as:

``` text
memory://project/context
memory://active/context
memory://progress
memory://decisions
```

This is useful evidence that the information model can be separated from
its physical storage.

Reference:

-   https://github.com/dazeb/cline-mcp-memory-bank

An MCP implementation may eventually be appropriate, particularly for:

-   concurrency,
-   transactional updates,
-   centralized shared state,
-   validation,
-   querying,
-   cross-agent access.

It should not be required for the first version.

------------------------------------------------------------------------

# Architectural Layers

The design can be thought of as several independent layers:

``` text
┌─────────────────────────────┐
│ Agent / Session             │
├─────────────────────────────┤
│ Project Context Skill       │
│                             │
│ - routing                   │
│ - extraction                │
│ - synthesis                 │
│ - lifecycle                 │
│ - validation                │
├─────────────────────────────┤
│ Context Information Model   │
│                             │
│ goals                       │
│ decisions                   │
│ discoveries                 │
│ issues                      │
│ non-goals                   │
│ deferred work               │
│ tasks                       │
│ questions                   │
├─────────────────────────────┤
│ Storage / Editing Layer     │
│                             │
│ initially: Markdown/files   │
│ later: transactional MCP    │
└─────────────────────────────┘
```

This separation is important.

The **skill defines behavior**.

The **information model defines semantics**.

The **storage layer defines persistence and concurrency guarantees**.

They should not be unnecessarily coupled.

------------------------------------------------------------------------

# Agent-Agnostic Design

The core skill should not depend heavily on:

-   Cline,
-   Claude Code,
-   Codex,
-   Cursor,
-   a particular IDE,
-   a particular model provider.

Instead, define one canonical project-context behavior and provide thin
adapters where necessary.

For example:

``` text
project-context/
├── SKILL.md
├── templates/
│   ├── INDEX.md
│   ├── current.md
│   ├── decisions.md
│   └── tasks.md
└── adapters/
    ├── claude/
    ├── cline/
    ├── codex/
    └── cursor/
```

The exact packaging can be determined after the behavioral contract is
established.

------------------------------------------------------------------------

# Initial Implementation Plan

## Phase 1 --- Define the Contract

Create the skill specification defining:

-   purpose,
-   context categories,
-   index format,
-   routing behavior,
-   update rules,
-   decision lifecycle,
-   task lifecycle,
-   compaction rules,
-   subject-file creation rules,
-   validation rules.

Avoid implementation complexity at this stage.

The important artifact is a precise behavioral specification.

------------------------------------------------------------------------

## Phase 2 --- Markdown Reference Implementation

Implement the model using ordinary files.

Example:

``` text
.context/
├── INDEX.md
├── goals.md
├── current.md
├── decisions.md
├── tasks.md
└── topics/
```

Test whether agents reliably:

-   load the index,
-   select relevant files,
-   avoid unnecessary files,
-   update context appropriately,
-   preserve important rationale,
-   avoid turning context into a diary.

------------------------------------------------------------------------

## Phase 3 --- Evaluation

Run the skill across longer multi-session projects.

Measure:

### Retrieval Efficiency

How much context is loaded per task compared with loading the entire
context directory?

### Reconstruction Accuracy

Can a new agent understand the relevant state without chat history?

### Decision Preservation

Does the agent avoid proposing previously rejected alternatives without
new justification?

### Non-Goal Preservation

Does the agent avoid implementing deliberately excluded work?

### Task Continuity

Can a new session identify the correct next work?

### Context Growth

Does context remain compact over time?

### Routing Accuracy

Does the agent select the files actually needed for a task?

------------------------------------------------------------------------

## Phase 4 --- Improve Structure

Based on evaluation, introduce features such as:

-   structured metadata,
-   stable IDs,
-   relationship validation,
-   automatic compaction,
-   context-size budgets,
-   stale-context detection,
-   explicit provenance.

Markdown should remain human-readable even if lightweight
machine-readable conventions are introduced.

------------------------------------------------------------------------

## Phase 5 --- Transactional Storage

If multiple agents are routinely operating concurrently, add
transactional editing semantics.

Possible capabilities:

-   compare-and-swap writes,
-   content hashes,
-   optimistic locking,
-   atomic multi-file transactions,
-   conflict detection,
-   structured patches,
-   validation before commit.

This could be implemented through the broader transactional file-editing
service or MCP layer rather than embedded directly into the context
skill.

------------------------------------------------------------------------

## Phase 6 --- Optional Intelligent Retrieval

Only if deterministic index routing becomes insufficient, investigate:

-   embeddings,
-   semantic search,
-   graph traversal,
-   hybrid retrieval,
-   automatic context ranking.

The index should remain useful even if semantic retrieval is added.

A hybrid system might use:

``` text
task
 │
 ├── deterministic INDEX routing
 │
 └── semantic retrieval
        │
        ▼
candidate context
        │
        ▼
rank / deduplicate
        │
        ▼
minimum sufficient context
```

This avoids making opaque semantic search the sole mechanism determining
what an agent knows.

------------------------------------------------------------------------

# Key Design Principles

## 1. Persist Knowledge, Not Activity

Record what future agents need to know, not everything that happened.

## 2. Retrieve Minimally

The correct context is the **minimum sufficient context**, not the
maximum available context.

## 3. Preserve Rationale

Knowing why a decision exists is often more valuable than knowing the
decision alone.

## 4. Preserve Important Dead Ends

Rejected approaches should remain discoverable when forgetting them
would cause repeated work.

## 5. Make Intentional Omissions Explicit

Non-goals and deferred work prevent agents from interpreting absence as
error.

## 6. Prefer Current Synthesis Over Chronology

Context should describe the project as it is now while preserving only
history that matters.

## 7. Drive Open Items Toward Disposition

Tasks, issues, and questions should move toward explicit terminal
states.

## 8. Keep Humans in the Loop

The context should remain readable, inspectable, and manually
correctable.

## 9. Separate Semantics From Storage

The project-context model should survive a transition from Markdown
files to a transactional service.

## 10. Design for Multiple Agents

Even if the first implementation is simple, do not assume project
context is permanently single-writer or single-session.

------------------------------------------------------------------------

# Central Design Question

The core question for the skill is not merely:

> What should the agent remember?

It is:

> What durable project knowledge should be maintained, and for any given
> task, what is the minimum sufficient subset of that knowledge the
> agent must retrieve to reason correctly?

That makes the proposed system more than persistent memory.

It is a combination of:

-   **persistent project memory,**
-   **progressive context shaping,**
-   **progressive disclosure,**
-   **context routing,**
-   **knowledge synthesis,**
-   **decision history,**
-   **work-state management,**
-   and eventually **transactional shared state**.

The first implementation should deliberately remain simple: establish
these semantics using Markdown and a well-defined skill before
introducing more complex infrastructure.
