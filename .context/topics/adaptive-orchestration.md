# Adaptive Orchestration Skill

## Current Direction

Add an adaptive model/context orchestration capability as a sibling skill or plugin. Its purpose is to manage execution policy for tasks while using `project-context` as the durable project knowledge substrate.

## Responsibility Boundary

`project-context` owns:

- durable project knowledge;
- context indexing and selective retrieval;
- synthesized updates;
- decisions, discoveries, issues, non-goals, deferred work, and tasks.

Adaptive orchestration should own:

- task assessment;
- model tier and reasoning-effort policy;
- delegation and subagent context contracts;
- context-budget strategy;
- escalation and de-escalation rules;
- verification and independent review policy;
- provider capability mappings.

## Integration Contract To Define

Prefer a narrow conceptual contract rather than coupling orchestration to `.context/` internals:

```text
project-context.resolve(task_descriptor) -> context_manifest
project-context.persist(durable_updates) -> update_plan
```

The orchestration skill should ask for the minimum persisted context required for the current task, then return durable findings, decisions, issues, or actions to `project-context` for persistence.

## MVP Scope

- Read a user or project execution profile if present.
- Classify the task with lightweight dimensions such as complexity, consequence, ambiguity, scope, context volume, and verification availability.
- Select abstract model tier, reasoning tier, delegation pattern, context policy, verification strategy, and escalation threshold.
- Use isolated workers for context-heavy exploration when the environment supports them.
- Persist only durable project conclusions through `project-context`; discard exploratory transcripts.

## Non-Goals

- Do not hard-code current vendor model names into core policy.
- Do not make exact cost accounting mandatory for the MVP.
- Do not store verbose execution transcripts as durable project context.
- Do not assume every runtime can enforce model switching or subagent delegation.

## Related Context

- decisions.md
- tasks/current.md
