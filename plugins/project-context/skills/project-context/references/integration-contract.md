# Project Context Integration Contract

Use this reference when another skill, plugin, wrapper, MCP adapter, subagent, or orchestration layer needs to ask `project-context` for durable project knowledge or return durable updates.

This is a conceptual contract. It defines stable behavior and data expectations, not a required transport, command name, MCP schema, or on-disk file layout.

## Responsibility Boundary

`project-context` owns:

- index-first routing for durable project context;
- minimum sufficient context selection;
- synthesized durable updates;
- decisions, discoveries, issues, non-goals, deferred work, tasks, and open questions;
- context compaction and reference validation.

Callers own:

- task classification and execution policy;
- model tier, reasoning effort, and provider mapping;
- delegation or subagent topology;
- context-budget strategy outside persisted project memory;
- escalation, de-escalation, and verification policy;
- ephemeral transcripts, scratch notes, and cost or latency telemetry unless those facts become durable project knowledge.

## Operation: Resolve Context

Conceptual signature:

```text
project-context.resolve_context(task_descriptor) -> context_manifest
```

The caller supplies a task descriptor with enough detail to route context without reading every file:

- objective: the current task or question;
- scope: known repository, package, feature, document, or subsystem boundaries;
- anchors: relevant paths, symbols, issue IDs, plan names, or user-mentioned artifacts;
- constraints: explicit user instructions, compatibility requirements, non-goals, or deadlines;
- output intent: implementation, review, planning, explanation, validation, or handoff;
- context budget, if the caller needs a capped response.

`project-context` returns a context manifest that is intentionally smaller than the full context store:

- task-relevant synthesis of durable facts;
- context files or sections selected for the task, with why each was selected;
- active decisions, non-goals, blockers, issues, and open questions that affect the task;
- current tasks or next actions that could change the caller's work;
- omitted areas when a nearby context file was deliberately skipped;
- any missing, ambiguous, or contradictory context that requires user or maintainer attention.

The manifest may include file paths, headings, or short excerpts when that is the most portable way to reference source context. Callers should treat those references as a route, not as permission to depend on the current `.context/` directory topology.

## Operation: Persist Updates

Conceptual signature:

```text
project-context.persist_updates(durable_updates) -> update_result
```

The caller supplies only updates that pass the durable knowledge test. Each update should include a type, concise content, evidence or rationale, and any known destination hint.

Supported durable update types:

- finding: a discovery that should change future reasoning;
- decision: a new, changed, superseded, rejected, or proposed decision;
- issue: a durable problem, limitation, risk, or accepted issue;
- action: an open, completed, blocked, deferred, cancelled, rejected, superseded, or accepted-as-is task;
- non_goal: an intentional omission or boundary;
- current_state: a material change to working state, blockers, recent changes, or next steps;
- question: an open question that materially affects future work.

`project-context` applies the context lifecycle rules before writing:

- reject or summarize ephemeral transcript detail;
- merge related updates into existing synthesized context;
- move tasks toward terminal disposition instead of duplicating them;
- supersede decisions explicitly when prior rationale still matters;
- preserve portability across Codex and Claude Code;
- re-read target context files before editing when concurrent work may exist.

The update result should state what changed, what was skipped as non-durable, where durable information was written, and any conflicts or follow-up questions.

## Caller Rules

- Ask for context with a specific task descriptor; do not request all context by default.
- Read only the context manifest and the files or sections it routes you to.
- Return durable conclusions through `persist_updates`; do not append raw transcripts or scratch exploration.
- Do not make `project-context` choose models, subagents, reasoning effort, or verification strategy.
- Do not depend on a particular `.context/` subfile remaining stable unless the manifest or project docs declare it stable.

## Adapter Rules

Adapters may expose these operations as skill instructions, CLI commands, MCP tools, app actions, or in-process functions. Regardless of transport, keep the semantics stable:

- `resolve_context` returns a minimal manifest, not a full context dump.
- `persist_updates` returns a synthesized update result, not a blind append confirmation.
- file paths and headings are references into the current project context, not the integration boundary itself.
- transport-specific metadata must stay out of shared `SKILL.md` frontmatter unless compatibility validation confirms it is accepted by all target environments.

## Minimal Example

```text
resolve_context({
  objective: "Scaffold adaptive orchestration as a sibling skill",
  scope: "plugins/ and marketplace manifests",
  anchors: ["topics/adaptive-orchestration.md", "decisions.md"],
  constraints: ["preserve Codex and Claude Code compatibility"],
  output_intent: "implementation"
})

-> context_manifest:
   summary: "Adaptive orchestration is a sibling capability. project-context only supplies durable context."
   selected_context:
     - ".context/decisions.md#DEC-002" because it defines the boundary
     - ".context/topics/adaptive-orchestration.md" because it defines MVP scope and non-goals
     - ".context/topics/plugin-marketplace.md" because it defines portable plugin layout
   omitted:
     - ".context/tasks/completed.md" because completed history does not affect this scaffold
```

```text
persist_updates({
  action: "Completed project-context integration contract documentation",
  finding: "The contract is behavior-level and transport-independent; orchestration remains a sibling responsibility."
})

-> update_result:
   changed:
     - ".context/tasks/current.md"
     - ".context/tasks/completed.md"
     - ".context/topics/adaptive-orchestration.md"
   skipped:
     - "No execution transcript persisted because it is not durable project knowledge."
```
