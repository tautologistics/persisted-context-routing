# Launch Enforcement Backlog

Use this file for prioritized work that turns adaptive orchestration from assessment guidance into task/session launch control. The shared policy stays abstract; concrete model names, effort flags, task-chip controls, and provider values stay in runtime-owned mappings.

## Goal

Adaptive orchestration should be able to run in a parent agent or launcher, assess the next task, map `model_tier` and `reasoning_effort` to actual runtime controls, and create or prepare the child task/session so the requested model and reasoning level are actually used.

## Priority Order

### P0 - Make Launch Control Executable

#### AO-014 - Finalize Launch Directive Fixtures

Status: Completed

Define executable examples for `launch_directive` outputs across low, standard, strong, and frontier profiles.

Acceptance criteria:

- Fixtures cover Codex task creation and Claude Code task/session creation.
- Each fixture includes `execution_profile`, mapped launch controls, child prompt, prelaunch checks, fallback behavior, and expected launch result.
- Fixtures distinguish mapped, recommendation-only, approval-required, and unavailable controls.
- Shared fixtures use abstract values; runtime-specific fixtures keep concrete model and effort values in runtime mapping files.

Completion: `references/launch-directive-fixtures.md` provides abstract small, standard, strong, and frontier fixtures with child-prompt, prelaunch, fallback, and expected-result checks. Codex and Claude Code concrete projections remain in their respective runtime mappings. AO-015 is now the next P0 task.

#### AO-015 - Implement Codex Task Launch Adapter

Status: Completed

Implement or document the smallest Codex parent-launcher path that consumes a launch directive and calls Codex task creation with concrete `model` and `thinking` values.

Acceptance criteria:

- Uses the Codex task creation surface to set `model` and `thinking` before child task creation.
- Maps `small`, `standard`, `strong`, and `frontier` through `runtime-mappings/codex-task-launch.md`.
- Maps `low`, `medium`, and `high` reasoning effort to supported thinking values.
- Includes the abstract profile and durable context expectations in the child prompt.
- Records fallback status when a requested model/thinking pair is unavailable.

Completion: `runtime-mappings/codex-task-launch.md` now defines the Codex-owned parent adapter: it validates a launch directive, sends mapped `model` and `thinking` in the same pre-dispatch task-creation request, keeps the child prompt abstract, and records mapped, unavailable, recommendation-only, approval-required, or rejected outcomes without claiming that a running child can repair its own launch controls.

#### AO-016 - Add Codex Launch Verification Harness

Status: Completed

Add a repeatable smoke check that proves a parent Codex task can generate a launch directive and dispatch a child task with the selected launch metadata.

Acceptance criteria:

- Verifies model/thinking metadata is sent through launch controls, not only prompt text.
- Captures child task ID or queued client task ID as the launch result.
- Confirms fallback behavior when launch metadata cannot be applied.
- Does not require irreversible side effects or broad repository mutation.

Completion: `references/codex-launch-verification.md` and `scripts/verify-codex-launch-adapter.mjs` provide a repeatable no-dispatch smoke check for the AO-015 request shape, portable-core leakage, launch-result identifiers, and truthful fallback handling. The reference also defines an opt-in low-risk live-dispatch observation that records a ready task ID or queued client ID only when a parent is authorized to create the child.

#### AO-017 - Implement Claude Code CLI Launch Adapter

Status: Completed

Implement or document the smallest Claude Code launcher path that maps abstract tiers and reasoning effort to Claude Code session/task creation controls.

Acceptance criteria:

- Uses current Claude Code `--model` and `--effort` or agents-view equivalent controls when available.
- Maps `small`, `standard`, `strong`, and `frontier` through `runtime-mappings/claude-code-task-launch.md`.
- Maps `low`, `medium`, and `high` reasoning effort through the runtime effort control.
- Falls back to recommendation-only prompt guidance only when launch controls are unavailable.
- Refreshes the mapping against current Claude Code docs before relying on version-sensitive flags or aliases.

Completion: `runtime-mappings/claude-code-task-launch.md` now defines the Claude Code-owned parent CLI adapter. It validates a launch directive, sends mapped `--model` and `--effort` controls with the abstract child prompt in one pre-launch command, preserves truthful unavailable, recommendation-only, approval-required, or rejected outcomes, and does not claim a running child can repair launch controls. `references/claude-code-launch-verification.md` and `scripts/verify-claude-code-launch-adapter.mjs` provide a repeatable no-dispatch check plus an authorization-gated local CLI observation.

#### AO-018 - Define Claude Code Task-Chip Control Path

Status: Completed

Define how adaptive orchestration should drive Claude Code UI task-chip creation when model and effort controls exist outside the CLI path.

Acceptance criteria:

- Documents the task-chip fields or UI controls that correspond to model and effort selection.
- Defines how a parent agent should set those controls before dispatch.
- Specifies how to report unavailable or manually required controls.
- Keeps UI-specific labels in runtime-owned mapping docs.

Completion: `runtime-mappings/claude-code-task-launch.md` now defines the Claude Code-owned agent-view and task-chip path. Agent view is the documented UI-oriented dispatch path and applies mapped model and effort defaults before the child prompt is submitted. Desktop task chips are documented as creating a new session with a worktree but not as exposing per-chip model or effort fields, so the mapping treats them as session-creation UI only unless a target runtime directly observes those controls. `scripts/verify-claude-code-task-chip-path.mjs` provides the focused no-dispatch source check.

### P1 - Make Mappings Reliable Across Agents

#### AO-019 - Add Runtime Capability Probe Contract

Status: Completed

Define how a launcher discovers available models, reasoning levels, delegation support, approval controls, and task creation capabilities before mapping a profile.

Acceptance criteria:

- Capability probe output is provider-neutral.
- Runtime-specific probes can include concrete values but normalize them before shared policy consumes them.
- Probe results include supported, unavailable, approval-required, user-action-required, and unknown states.
- Probe distinguishes launch-time controls, in-session controls, current-session observation, subagent controls, and GUI/manual handoff controls.
- Probe records whether the runtime can report the active model and reasoning effort before substantive work begins.
- Probe records whether a running session can change its own model or reasoning effort, whether user confirmation is required, and whether the change affects the current turn, next request, or only future sessions.
- Probe records whether child tasks, background agents, forked skills, or GUI-created sessions return parent-visible identifiers.
- Stale or missing probe data forces recommendation-only fallback or pause for review on high-risk work.

Completion: `references/runtime-capability-probe.md` defines a portable probe request/result boundary before profile-to-runtime mapping. It normalizes launch, current-session observation, in-session switching, subagent, GUI/manual handoff, and parent-visible child-identifier facts; it also records confirmation, effect timing, freshness, and safe fallback for stale, missing, or unknown evidence. Runtime-specific discovery remains in runtime-owned mappings. `scripts/verify-runtime-capability-probe.mjs` checks the shared contract surface and concrete-runtime leak boundary.

#### AO-032 - Define In-Session Control Reconciliation

Status: Completed

Define the startup guard a running agent uses when its required abstract `model_tier` or `reasoning_effort` may not match the active runtime.

Acceptance criteria:

- Defines a provider-neutral `control_reconciliation` result with requested profile, observed current controls, switch attempt status, user-action requirement, and next action.
- Requires the agent to check or ask about active model and effort before substantive tool work when the initial prompt requires stronger controls than the current session may have.
- Distinguishes runtime-enforced switching from prompt-only guidance.
- Defines fallback behavior when the runtime cannot query current model, cannot query current effort, or cannot verify a requested switch.
- Requires pause or relaunch when a weaker unknown state would be inadequate for the task's consequence, ambiguity, or verification policy.
- Keeps concrete slash commands, UI labels, environment variables, and hook fields in runtime-owned mappings.

Completion: `references/control-reconciliation.md` now defines the provider-neutral `control_reconciliation` contract with requested profile, observed active controls, observation freshness, switch attempt status, confirmation or user-action needs, effect timing, accepted-switch verification, effective controls, fallback adequacy, and next action. It requires observation or a user question before substantive work when stronger controls may be necessary, treats prompt-only guidance as not runtime-enforced, and pauses, relaunches, or blocks when unknown weaker controls are inadequate. `scripts/verify-control-reconciliation.mjs` provides the focused source check.

#### AO-033 - Map Claude Code Skill And Subagent Controls

Status: Completed

Extend the Claude Code runtime-owned mapping to cover model and effort controls for skills, forked skills, subagents, background agents, and in-session correction.

Acceptance criteria:

- Refreshes current Claude Code documentation for `/model`, `/effort`, `/status`, skill frontmatter, subagent frontmatter, Agent/Task tool fields, hooks, Bash environment fields, background agents, and task chips.
- Maps skill frontmatter `model` and `effort` as turn-scoped controls and explains how `context: fork`, `agent`, and `background` affect the launched subagent.
- Maps subagent and Agent/Task model controls, and records effort support only where the current documented or observed schema supports it.
- Documents how Claude Code can observe current model and effort, including which values are visible to the model, hooks, or shell commands.
- Documents when in-session `/model` or `/effort` changes apply immediately, apply to the next request, require confirmation, or preserve the existing model after a rejected switch.
- Keeps task-chip behavior conservative: no per-chip model or effort metadata unless the target GUI exposes and verifies it.

Completion: `runtime-mappings/claude-code-task-launch.md` now maps Claude Code skill `model` and `effort` as turn-scoped controls; documents `context: fork`, `agent`, and `background` forked-skill behavior; covers subagent frontmatter model and effort; records Agent/Task model support without overclaiming an effort field; documents background-agent identifiers, status-line and telemetry observation paths, hooks and Bash environment boundaries, and `/model` or `/effort` correction timing. `scripts/verify-claude-code-skill-subagent-controls.mjs` provides the focused no-dispatch source check. AO-034 is now the next P1 task.

#### AO-034 - Map Codex Session, Subagent, And Fork Controls

Status: Completed

Extend the Codex runtime-owned mappings to cover in-session model/effort switching, current-control observation, subagent workflows, forked sessions, and parent-created GUI tasks.

Acceptance criteria:

- Refreshes current official Codex documentation for `/model`, `/status`, model picker behavior, reasoning effort controls, subagents, hooks, app-server session IDs, SDK thread creation, and GUI task creation.
- Distinguishes what a running Codex session can change itself from what only a parent launcher or GUI control plane can set at task creation.
- Documents whether current model and current reasoning effort are visible to the agent, hooks, CLI status, app-server metadata, or only to the user interface.
- Maps Codex subagent workflows and records whether child work exposes independent model/thinking controls or inherits the parent session.
- Records the parent-visible identifier behavior for created tasks, forked tasks, queued client tasks, subagents, and hooks.
- Defines pause/relaunch fallback when Codex cannot verify that the active model or reasoning effort matches the required profile.

Completion: `runtime-mappings/codex-managed-task.md` now maps Codex current-session `/model`, `/reasoning`, and `/status` behavior; hook model visibility and reasoning-effort absence; app-server `thread.sessionId`, thread status, source kind, and fork correlation; parent-created task, follow-up, fork, SDK, and GUI/control-plane launch boundaries; subagent inheritance and explicit child model/effort configuration; `threadId` versus `clientThreadId` ready/queued identifier states; and AO-032 ask/relaunch/pause/block fallback when active controls cannot be verified. `runtime-mappings/codex-task-launch.md` now documents the same GUI, app-server, SDK, follow-up, and fork launch-boundary behavior. `scripts/verify-codex-session-subagent-controls.mjs` provides the focused no-dispatch source check. AO-035 is now the next P1 task.

#### AO-035 - Define Parallel GUI And Manual Handoff Semantics

Status: Completed

Define the cross-runtime behavior for launching parallel GUI-visible work when some runtimes expose programmable task creation and others expose human-clicked task chips or agent-view rows.

Acceptance criteria:

- Compares Codex app task creation, Codex subagent workflows, Claude Code agent view, Claude Code forked skills/background agents, and Claude Code desktop task chips.
- Defines which surfaces support programmatic dispatch, manual dispatch, parent-visible child identifiers, progress observation, cancellation, and result collection.
- Requires concrete model and effort metadata to be applied through pre-dispatch controls when available, not through child prompt text.
- Defines the manual handoff prompt shape when a human must click a task chip or choose UI controls before launch.
- Requires launch results to distinguish created, queued, manually-required, started-with-unknown-controls, not-launched, and rejected states.
- Leaves schemas, audit persistence, approval gates, and end-to-end launch scenarios to their existing follow-on tasks unless this task exposes a necessary contract gap.

Completion: `references/parallel-gui-manual-handoff.md` now defines portable parallel GUI/manual handoff semantics, including surface comparison dimensions, manual handoff prompt shape, normalized `created`, `queued`, `manually_required`, `started_with_unknown_controls`, `not_launched`, and `rejected` launch states, and separate progress observation, cancellation, result collection, and child-identifier reporting. Codex and Claude Code runtime-owned mappings project their concrete task creation, subagent, forked/background, agent-view, and task-chip surfaces into that normalized shape. `scripts/verify-parallel-gui-manual-handoff.mjs` provides the focused no-dispatch source check. AO-020 is now Completed; AO-021 is the next P1 task.

#### AO-020 - Add Versioned Runtime Mapping Schema

Status: Completed

Define a small schema for runtime-owned model/effort mappings so Codex, Claude Code, and later agents can share validation rules without sharing provider values.

Acceptance criteria:

- Schema validates abstract tier coverage, effort coverage, fallback rules, and refresh metadata.
- Concrete model names and flags remain in runtime mapping files.
- Missing required mappings fail validation before launch.
- Schema supports host/account-specific overrides without changing shared policy.

Completion: `references/runtime-mapping-schema.md` defines schema version 1: a `# runtime-mapping-conformance` block that every runtime mapping embeds, requiring a supported integer schema version, `refresh_metadata` (`last_refreshed` date, at least one `sources` entry, `drift_review`), exact abstract coverage of `model_tier` (`small|standard|strong|frontier`) and `reasoning_effort` (`low|medium|high`), a `fallback_rules` pointer, and a `host_account_overrides` declaration. Host/account differences are expressed as separate override files that may replace concrete values or narrow `frontier` but must not rename abstract tiers/efforts, change fallback semantics, or move concrete values into shared policy. `codex-task-launch.md` and `claude-code-task-launch.md` now carry conforming blocks. `scripts/verify-runtime-mapping-schema.mjs` validates both mappings offline, checks the schema reference stays provider-neutral, and runs negative self-test fixtures proving a missing tier, missing effort, absent fallback rules, or absent refresh metadata each fail validation before launch. AO-021 is now the next P1 task.

#### AO-021 - Add Child Prompt Compiler

Status: Completed

Create a reusable prompt template or compiler that turns a launch directive into a child task prompt.

Acceptance criteria:

- Prompt includes objective, scope, routed context boundary, selected profile, verification, escalation, and durable persistence instructions.
- Prompt does not duplicate concrete model or effort metadata when those are sent through launch controls.
- Prompt includes fallback disclosure when launch controls are unavailable.
- Prompt is portable across Codex and Claude Code.

Completion: `references/child-prompt-compiler.md` defines the single provider-neutral `compile_child_prompt(launch_directive) -> child_task_prompt` operation: ordered Objective, Scope, Routed context boundary, Selected execution profile (every abstract field verbatim), Verification, Escalation, Durable persistence, and Launch controls sections, using abstract values only. When `model_tier`, `reasoning_effort`, and `delegation` are all `mapped` the prompt states the controls rode through pre-dispatch metadata and does not restate concrete values; when any control is `recommendation_only`/`unavailable` the compiler adds a mandatory "not enforced through launch controls" fallback disclosure, and `approval_required` adds a gated-action stop. The Codex and Claude Code mappings' "Child Prompt Additions" now point at the compiler instead of forking the prompt shape. `scripts/verify-child-prompt-compiler.mjs` checks the contract, provider neutrality across shared-core files, the runtime-mapping pointers, and negative self-tests proving a missing section, mapped-control metadata leakage, and an absent fallback disclosure each fail validation. AO-022 (launch result and audit record) is now the next P1 task.

#### AO-022 - Add Launch Result And Audit Record

Status: Completed

Define the durable, compact record produced after launch so the parent can verify what was requested, mapped, launched, or blocked.

Acceptance criteria:

- Records requested abstract profile, mapped runtime controls, fallback status, child task identifier, and next action.
- Omits raw transcripts and provider telemetry unless synthesized into durable context.
- Flags mismatches between requested and launched model/effort controls.
- Supports post-launch reassessment if the child reports a launch-control gap.

Completion: `references/launch-result-record.md` defines the provider-neutral `record_launch_result(launch_directive, runtime_launch_result) -> launch_result_record`. The `launch_result_record/v1` shape carries the abstract `requested_profile` (never mutated), `mapped_controls` for `model_tier`/`reasoning_effort`/`delegation` with status in `mapped|recommendation_only|approval_required|unavailable|rejected`, `fallback_status`, the normalized `launch_state` (`created|queued|manually_required|started_with_unknown_controls|not_launched|rejected`), `child_identifier`, a `control_mismatch` block, and `next_required_action` in `none|ask_user|request_approval|pause_for_review|block`. Concrete runtime values are never enumerated; they are referenced only through an opaque `runtime_value_ref`, and the runtime mapping supplies an abstract `launched_tier`/`launched_effort` read-back so a requested-vs-launched mismatch is always flagged. A running child cannot repair its own launch controls: a child-reported gap sets `post_launch_reassessment` with `parent_action` in `reassess|relaunch|pause_for_review|block`, consistent with `control-reconciliation.md` and `reassessment.md` (relaunch stays a parent-side runtime action, not a new `next_required_action` value). Persistence stays synthesized-only per `project-context-handoff.md`: `excluded.raw_transcripts` is always `excluded`, provider telemetry is `excluded_unless_synthesized`, and any derived fact is a typed `durable_context_refs` entry. The Codex and Claude Code launch mappings' result-record sections now point at the shared record. `scripts/verify-launch-result-record.mjs` checks the contract, provider neutrality across shared-core files, the runtime-mapping pointers, and negative self-tests proving a missing required field, an unflagged requested-vs-launched mismatch, and embedded raw transcript/telemetry each fail validation. Observed and reconciled: `next_required_action` is a 5-value set in `launch-contract.md` and the runtime result blocks, while `parallel-gui-manual-handoff.md` adds `relaunch` to its own `parallel_launch_result.next_required_action`; the audit record keeps the 5-value set and carries relaunch under `post_launch_reassessment.parent_action`. AO-023 (launch approval gates) is now the next P1 task.

#### AO-023 - Add Launch Approval Gates

Status: Completed

Define approval behavior before launching high-cost, frontier, irreversible, public, credentialed, destructive, or otherwise high-consequence child tasks.

Acceptance criteria:

- Approval gates happen before child task creation.
- Approval requirements integrate with `human_gate`, `request_approval`, and `pause_for_review`.
- Runtime-specific approval mechanics stay in mappings or adapters.
- Denied or unavailable approval blocks launch when the fallback would be unsafe.

Completion: `references/launch-approval-gates.md` defines a provider-neutral pre-creation gate after capability and ordinary prelaunch checks. It requires explicit approval for frontier, high-cost, irreversible, public, credentialed, destructive, or other high-consequence launches and for `human_gate`/`request_approval`; pending approval requests approval, while denied or unavailable approval blocks when no safe no-launch or bounded-preparation fallback exists. The launch contract, fixtures, child-launch mappings, and audit record consume the normalized decision; concrete mechanics remain runtime-owned. `scripts/verify-launch-approval-gates.mjs` checks provider neutrality, runtime-mapping pointers, and negative gate data, unsafe fallback, and concrete-runtime leakage cases. AO-024 is now the next P1 task.

### P1 - Delegation And Multi-Task Launch

#### AO-024 - Implement Parallel Context Scan Launch Strategy

Status: Completed

Map `delegation: parallel_context_scan` into multiple child tasks or runtime-supported parallel reads when a parent launcher can coordinate them.

Acceptance criteria:

- Splits only independent read-only context scans.
- Gives each child a bounded context manifest and expected output shape.
- Reconciles child outputs before any write or conclusion.
- Falls back to sequential scan when only latency is lost.

Completion: `references/parallel-context-scan-launch.md` defines the provider-neutral `prepare_parallel_context_scan` strategy: only `independent_read_only` child scopes with bounded manifests, expected output shapes, and no write/conclusion authority may dispatch; each child remains behind `approval_gate.may_create_child`; and the parent reconciles all outputs before any write, conclusion, merge, public action, or dependent side effect. The sequential fallback is valid only when latency is lost. `launch-contract.md`, capability probe, GUI/manual handoff, launch record, shared skill, and Codex/Claude Code mappings point at the contract while concrete dispatch and identifiers remain runtime-owned. `scripts/verify-parallel-context-scan-launch.mjs` verifies provider neutrality and rejects dependent or write-capable scopes, missing manifests/output shapes, unreconciled side effects, unsafe sequential fallback, approval bypass, and concrete-runtime leakage. AO-025 is now the next P1 task.

#### AO-025 - Implement Implementation-Plus-Review Launch Strategy

Status: Completed

Map `delegation: implementation_plus_review` into an implementer child task plus a separate reviewer child task when the runtime supports it.

Acceptance criteria:

- Review task is launched with its own profile and prompt, not treated as the implementer's self-review.
- Parent coordinates handoff from implementation output to review input.
- Inline review fallback remains explicit when separate reviewer launch is unavailable.
- Commit/merge/push gates can require review completion for high-risk tasks.

Completion: `references/implementation-plus-review-launch.md` defines a provider-neutral two-stage strategy: the implementer and a separate read-only reviewer each receive their own profile and compiled prompt, each remains behind its own pre-creation approval decision, and the parent reconciles implementation into bounded review input before reviewer dispatch. The parent alone reconciles review output and owns commit, merge, push, or other side effects; `inline_second_pass` is explicit when independent review is unavailable, while material independence pauses or blocks. Codex and Claude Code mappings retain concrete dispatch and identifiers. `scripts/verify-implementation-plus-review-launch.mjs` rejects early reviewer launch, missing reviewer profile/prompt, unreconciled review before commit/merge/push, absent explicit fallback, approval bypass, and concrete-runtime leakage. AO-026 is now the next P1 task.

#### AO-026 - Define Human-Gate Launch Strategy

Status: Completed

Define how parent launchers prepare, pause, and request approval before launching tasks that require `delegation: human_gate`.

Acceptance criteria:

- Parent gathers enough context to explain the gated action.
- No child task is launched past the gated action until approval is granted.
- Approval request identifies side-effect category and fallback.
- Durable context records only the approved decision or open blocker, not raw approval transcript.

Completion: `references/human-gate-launch.md` now defines the provider-neutral strategy for `human_gate`: a parent collects enough bounded context to name the exact action, its side-effect category, approval scope, and safe fallback, then pauses before a child is created or the action begins. It reuses `launch-approval-gates.md`; no prompt, pending request, or prior unrelated grant may cross the gate. Both runtime mappings retain concrete mechanics, while `scripts/verify-human-gate-launch.mjs` rejects missing context, pre-grant launch/action, missing side-effect category or fallback, raw approval-transcript persistence, approval bypass, and concrete-runtime leakage. AO-027 is now the next P2 task.

### P2 - Harden And Expand

#### AO-027 - Add Cross-Agent Mapping Registry

Status: Completed

Create a registry that routes launch directives to runtime mappings for Codex, Claude Code, and future agent environments.

Acceptance criteria:

- Registry is provider-neutral at the shared layer.
- Runtime-specific entries live under runtime-owned files or adapter packages.
- Unknown agents fall back to recommendation-only launch directives.
- Registry can be extended without editing core policy.

Completion: `references/cross-agent-mapping-registry.md` defines a provider-neutral resolver over opaque runtime environment keys while preserving the existing launch-contract, capability-probe, mapping-schema, approval-gate, and launch-result-record boundaries. `runtime-mappings/registry.md` owns the current Codex and Claude Code entries; new conforming runtime-owned entries extend it without a core-policy edit. Unknown, missing, or unsupported mappings produce recommendation-only controls with an unchanged abstract profile and truthful no-dispatch `not_launched` fallback. `scripts/verify-cross-agent-mapping-registry.mjs` validates the shared/runtime boundary and rejects unknown/missing mapping, concrete runtime leakage, unsupported schema conformance, unsafe fallback, and profile mutation.

#### AO-028 - Add Mapping Drift Checks

Status: Completed

Add validation that reminds maintainers to refresh model aliases, effort levels, task-chip controls, and launch APIs before using a runtime mapping.

Acceptance criteria:

- Checks flag stale refresh metadata or missing source references.
- Runtime-specific docs refresh steps are recorded near each mapping.
- Drift does not break shared policy validation.
- High-risk launches pause when mapping freshness is unknown.

Completion: `references/mapping-drift-checks.md` adds provider-neutral selected-mapping freshness evaluation after schema validation and before mapping adaptation, without changing general shared-policy validation. Stale, missing, or unknown mapping evidence never becomes mapped enforcement; high-risk work pauses or blocks through the existing launch fallback. Codex and Claude Code mappings own their concrete refresh procedures. `scripts/verify-mapping-drift-checks.mjs` provides offline checks for stale metadata, missing source references, unsupported/unknown freshness, shared-core runtime leakage, and unsafe high-risk fallback. AO-029 is next.

#### AO-029 - Add End-To-End Launch Scenarios

Status: Completed

Create manual or automated scenarios that launch real or dry-run child tasks for Codex and Claude Code paths.

Acceptance criteria:

- Covers low, standard, strong, and frontier profiles.
- Covers mapped launch, recommendation-only fallback, approval-required launch, and unavailable launch controls.
- Verifies child prompts include profile, context, verification, escalation, and persistence instructions.
- Verifies concrete model/effort values remain runtime-owned.

Completion: `references/end-to-end-launch-scenarios.md` and `scripts/verify-end-to-end-launch-scenarios.mjs` add provider-neutral, offline scenario composition across the existing fixtures, registry, mapping schema/drift checks, capability probe, approval gate, prompt compiler, and result record. They cover Codex and Claude Code routes; small, standard, strong, and frontier profiles; mapped, recommendation-only, approval-required, and unavailable controls; complete abstract child prompt sections; and the concrete-control runtime boundary. Negative fixtures reject automatic dispatch without authorization, missing prompt sections, shared concrete-runtime leakage, missing result/control outcomes, and unsafe frontier fallback. The checker makes no network calls and creates, queues, or manually dispatches no child. AO-030 is next.

#### AO-030 - Package The Launcher Surface

Status: Completed

Expose the launch-time behavior through the plugin shape that users actually invoke.

Acceptance criteria:

- Documents the command, skill flow, script, MCP tool, or UI integration that performs launch preparation.
- Provides Codex and Claude Code usage examples.
- States which parts are automatic and which remain manual for each runtime.
- Includes validation instructions for marketplace installation.

Completion: `references/launcher-surface.md` packages the installed skill's existing context-routing, profile, directive, mapping, freshness, capability, prompt, approval, result, and scenario contracts as one no-dispatch preparation flow. It supplies Codex and Claude Code examples, makes separately authorized runtime-owned dispatch explicit, and points to marketplace installation and validation. `scripts/verify-launcher-surface.mjs` rejects a missing entry point, omitted runtime disclosure, shared concrete-control leakage, unsafe automatic dispatch, and missing validation guidance; the focused contract checks and Claude marketplace validation pass. AO-031 remains deferred until repeated compact outcomes justify advisory feedback.

#### AO-031 - Add Policy Feedback Loop

Status: Deferred

Use repeated launch outcomes to improve mapping recommendations without making cost, provider pricing, or hidden heuristics part of core profile selection.

Acceptance criteria:

- Consumes compact launch results and verification outcomes.
- Keeps learned behavior advisory until enough evidence supports a policy change.
- Preserves AO-013: cost observations remain optional and adapter-owned.
- Records durable findings through `project-context` only when they change future reasoning.
