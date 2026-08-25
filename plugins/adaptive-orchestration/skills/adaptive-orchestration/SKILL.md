---
name: adaptive-orchestration
description: Assess tasks and choose adaptive execution policy while delegating durable project context to project-context.
---

# Adaptive Orchestration

Use this skill when a task needs explicit execution policy for model tier, reasoning effort, delegation, context use, verification, escalation, or durable persistence.

Adaptive orchestration owns execution policy. It assesses the task, selects abstract execution guidance, and decides when to reassess, escalate, delegate, or verify. It must not hard-code provider-specific model names in shared policy or shared skill frontmatter.

`project-context` owns durable project context. When persisted project knowledge is relevant, call `project-context` to resolve the minimum durable context before assessment and to persist durable outcomes after execution. Adaptive orchestration should not take ownership of `.context/` topology or durable context storage.

## Responsibility Boundary

Adaptive orchestration owns:

- task assessment and execution profile guidance;
- abstract model tier and reasoning-effort policy;
- delegation, context-budget, escalation, and verification policy;
- reassessment triggers and persistence policy.

`project-context` owns:

- durable project knowledge routing;
- selective persisted context retrieval;
- synthesized durable updates;
- decisions, findings, issues, non-goals, actions, and open questions.

## Default Flow

1. Build a concise task descriptor from the user request, scope, anchors, constraints, and intended output.
2. Call `project-context` for the minimum durable context needed when project context may affect the task.
3. Read `references/policy.md` when task assessment, model tier selection, reasoning effort selection, or an `execution_profile` is needed.
4. Assess the task and return execution policy using abstract tiers and runtime-portable guidance.
5. Reassess when verification fails, scope changes, high-consequence evidence appears, context contradicts the current plan, or the user corrects direction.
6. Return only durable outcomes to `project-context`; discard exploratory transcripts and routine process notes.

## Policy References

- `references/policy.md`: task assessment dimensions, abstract `execution_profile` schema, default model tier and reasoning effort policy, delegation, context, verification, escalation, and persistence policy.
