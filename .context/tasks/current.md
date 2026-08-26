# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-010 - Add Provider Or Runtime Mapping Example

Add the first runtime-owned mapping example for translating abstract tiers, reasoning effort, delegation, approval, and verification fields into a specific runtime's supported behavior while keeping provider-specific names out of shared core policy.

Dependencies: AO-009.

### AO-011 - Prototype Delegation Execution Policy

Test how `parallel_context_scan`, `implementation_plus_review`, and `human_gate` can be executed or emulated in the available runtime while preserving the enforcement boundary.

Dependencies: AO-009; AO-010 if the prototype targets a runtime-specific mapping.

### AO-012 - Add Model Switching Application Policy

Define how a runtime should apply, emulate, or decline `model_tier` and `reasoning_effort` recommendations after an `execution_profile` is produced.

Dependencies: AO-009; AO-010 for a concrete runtime mapping.

## Checkpoints

- During AO-010: use the AO-009 adapter contract and AO-008 evaluation scenarios as test targets for any provider or runtime mapping.
- After AO-010 through AO-012: verify runtime-owned mappings and execution policies do not leak provider-specific values into shared `SKILL.md` or core policy references.

## In Progress

- None currently.

## Blocked

- None currently.
