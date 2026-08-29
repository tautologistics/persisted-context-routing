# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-012 - Add Model Switching Application Policy

Define how a runtime should apply, emulate, or decline `model_tier` and `reasoning_effort` recommendations after an `execution_profile` is produced.

Dependencies: AO-009; AO-010 for a concrete runtime mapping.

## Checkpoints

- During AO-012: use the runtime-owned mapping, AO-009 adapter contract, and AO-008 evaluation scenarios as test targets for model tier and reasoning-effort application behavior.
- After AO-012: verify runtime-owned execution policies do not leak provider-specific values into shared `SKILL.md` or core policy references.

## In Progress

- None currently.

## Blocked

- None currently.
