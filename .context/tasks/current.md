# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-022 - Add Launch Result And Audit Record

Define the durable, compact record produced after launch so the parent can verify what was requested, mapped, launched, or blocked: requested abstract profile, mapped runtime controls, fallback status, child task identifier, and next action; no raw transcripts or provider telemetry unless synthesized; flag requested-vs-launched mismatches; support post-launch reassessment when the child reports a launch-control gap.

Dependencies: AO-014 through AO-021.

Priority: P1. Full launch-enforcement backlog: `.context/topics/adaptive-orchestration/launch-enforcement.md`.

## Recently Completed

- AO-021 - Added the provider-neutral child prompt compiler (`references/child-prompt-compiler.md`): `compile_child_prompt(launch_directive) -> child_task_prompt` with ordered Objective/Scope/Routed context boundary/Selected execution profile/Verification/Escalation/Durable persistence/Launch controls sections in abstract values only; mapped controls are not restated as concrete metadata, non-`mapped` controls get a mandatory "not enforced through launch controls" fallback disclosure. Both runtime mappings' "Child Prompt Additions" point at the compiler. `scripts/verify-child-prompt-compiler.mjs` self-tests that a missing section, mapped-control metadata leakage, and an absent fallback disclosure each fail validation.
- AO-020 - Added the versioned runtime mapping schema (`references/runtime-mapping-schema.md`, schema version 1), conforming blocks in the Codex and Claude Code launch mappings, and `scripts/verify-runtime-mapping-schema.mjs` with negative self-tests proving missing tier/effort/fallback/refresh-metadata each fail validation before launch.

## In Progress

- None currently.

## Blocked

- None currently.
