# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

## Recently Completed

- AO-024 - Added `references/parallel-context-scan-launch.md`, the provider-neutral strategy for `parallel_context_scan`: only independently scoped read-only children with a bounded context manifest and expected output shape may run concurrently; every child passes the existing pre-creation approval gate; and the parent reconciles outputs before any write, conclusion, merge, public action, or dependent side effect. The latency-only sequential fallback preserves those safety boundaries. Codex and Claude Code mappings retain concrete dispatch and identifier mechanics, while `scripts/verify-parallel-context-scan-launch.mjs` rejects dependent/write-capable children, missing manifests or output shapes, unreconciled conclusion/write attempts, unsafe fallback, approval bypass, and runtime leakage. AO-025 is next.
- AO-023 - Added provider-neutral pre-creation approval gates in `references/launch-approval-gates.md`. `launch-contract.md` blocks task creation, queued setup, and manual dispatch unless an explicit gate permits the bounded child; unsafe denied or unavailable fallback blocks. The fixtures, audit record, both runtime mappings, and skill flow consume the normalized decision while concrete approval mechanics remain runtime-owned. `scripts/verify-launch-approval-gates.mjs` rejects missing gate data, unsafe denied/unavailable fallbacks, and concrete-runtime leakage.
- AO-022 - Added the durable launch result and audit record (`references/launch-result-record.md`): `record_launch_result(launch_directive, runtime_launch_result) -> launch_result_record` (`launch_result_record/v1`) carrying the abstract `requested_profile` (never mutated), `mapped_controls` statuses, `fallback_status`, the normalized `launch_state`, `child_identifier`, a `control_mismatch` block, and the 5-value `next_required_action`. Concrete runtime values are referenced only via an opaque `runtime_value_ref`; the runtime mapping supplies abstract `launched_tier`/`launched_effort` so a requested-vs-launched mismatch is always flagged. A running child cannot repair its own controls: a child-reported gap drives `post_launch_reassessment.parent_action` (`reassess|relaunch|pause_for_review|block`) per `control-reconciliation.md`/`reassessment.md`. Persistence is synthesized-only: raw transcripts always excluded, telemetry excluded unless a typed `durable_context_refs` entry. Both launch mappings' result-record sections now point at the shared record. `scripts/verify-launch-result-record.mjs` self-tests that a missing required field, an unflagged mismatch, and embedded raw transcript/telemetry each fail validation.
- AO-021 - Added the provider-neutral child prompt compiler (`references/child-prompt-compiler.md`): `compile_child_prompt(launch_directive) -> child_task_prompt` with ordered Objective/Scope/Routed context boundary/Selected execution profile/Verification/Escalation/Durable persistence/Launch controls sections in abstract values only; mapped controls are not restated as concrete metadata, non-`mapped` controls get a mandatory "not enforced through launch controls" fallback disclosure. Both runtime mappings' "Child Prompt Additions" point at the compiler. `scripts/verify-child-prompt-compiler.mjs` self-tests that a missing section, mapped-control metadata leakage, and an absent fallback disclosure each fail validation.
- AO-020 - Added the versioned runtime mapping schema (`references/runtime-mapping-schema.md`, schema version 1), conforming blocks in the Codex and Claude Code launch mappings, and `scripts/verify-runtime-mapping-schema.mjs` with negative self-tests proving missing tier/effort/fallback/refresh-metadata each fail validation before launch.

## In Progress

- None currently.

## Blocked

- None currently.
