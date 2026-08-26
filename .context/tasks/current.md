# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-008 - Add Manual Evaluation Scenarios

Create a portable evaluation reference for the current instruction-only adaptive orchestration skill. Cover low-risk implementation, medium-risk review, ambiguous high-consequence work, failed verification reassessment, and unsupported runtime capability fallback. Expected outputs must use only abstract `execution_profile` values.

Acceptance criteria:

- Scenarios cover each current example class plus at least one reassessment case.
- Expected profiles are checkable against `references/policy.md` and `references/examples.md`.
- The evaluation reference works in both Codex and Claude Code without provider-specific model names.

Verification:

- Run `git diff --check`.
- Manually compare each expected profile against policy and examples.

Dependencies: AO-007.

### AO-009 - Define Runtime Adapter Contract

Define the minimal portable contract for adapting an abstract `execution_profile` into runtime behavior. The result should distinguish directly applied, emulated, unsupported, and approval-required fields.

Dependencies: AO-008.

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

- After AO-008: use the evaluation scenarios as test targets before implementing runtime adapters.
- After AO-009: confirm the adapter contract preserves provider-neutral shared policy.
- After AO-010 through AO-012: verify runtime-owned mappings and execution policies do not leak provider-specific values into shared `SKILL.md` or core policy references.

## In Progress

- None currently.

## Blocked

- None currently.
