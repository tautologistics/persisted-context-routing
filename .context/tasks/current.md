# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-015 - Implement Codex Task Launch Adapter

Implement the smallest Codex parent-launcher path that consumes the AO-014 launch directive fixtures and creates a child task with runtime-mapped `model` and `thinking` controls before the child starts.

Dependencies: AO-014.

Priority: P0. Full launch-enforcement backlog: `.context/topics/adaptive-orchestration/launch-enforcement.md`.

## Checkpoints

- During AO-015: apply model tier and reasoning effort before Codex child task creation when the parent launcher supports those controls.
- During AO-015: preserve the AO-014 fixture boundary: concrete Codex values stay in `runtime-mappings/codex-task-launch.md`, while shared fixtures and child prompts remain abstract.
- After AO-015: prove launch metadata is sent through Codex task creation rather than only included in child-prompt text.

## In Progress

- None currently.

## Blocked

- None currently.
