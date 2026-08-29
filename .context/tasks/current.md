# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-014 - Add Launch-Time Enforcement Contract

Finalize executable launch directive fixtures for the parent-launcher path that turns an abstract `execution_profile` into concrete task/session launch settings before a child agent starts.

Dependencies: AO-009 through AO-013.

Priority: P0. Full launch-enforcement backlog: `.context/topics/adaptive-orchestration/launch-enforcement.md`.

## Checkpoints

- During AO-014: model tier and reasoning effort must be applied before child task creation when the launcher supports those controls.
- During AO-014: concrete Codex model names, Claude Code aliases, thinking values, effort flags, task-chip controls, and provider-specific values must stay in runtime-owned mappings.
- After AO-014: verify shared core policy still uses only abstract `execution_profile` values and that child prompts carry verification, escalation, and durable persistence expectations.

## In Progress

- None currently.

## Blocked

- None currently.
